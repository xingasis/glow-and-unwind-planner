import { useEffect, useMemo, useRef, useState } from "react";

import type { ParsedJournal } from "@/lib/evening/journal";
import { parseJournal, type DiaryEntry } from "@/lib/evening/journal";
import { nightKey } from "@/lib/evening/storage";
import { cn } from "@/lib/utils";

interface RecognitionResultEvent {
  results: { isFinal: boolean; 0: { transcript: string } }[];
}
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionConstructor = new () => Recognition;

interface Props {
  diaries: DiaryEntry[];
  onDiaries: (entries: DiaryEntry[]) => void;
  onApply: (parsed: ParsedJournal) => void;
  onCandidates: (texts: string[]) => void;
}

const STATUS_LABEL = { done: "已完成", want: "想做", skip: "不做", unsure: "不确定" } as const;

export function VoiceJournal({ diaries, onDiaries, onApply, onCandidates }: Props) {
  const [draft, setDraft] = useState("");
  const [summary, setSummary] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedJournal | null>(null);
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [clips, setClips] = useState<{ id: string; url: string }[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const baseDraft = useRef("");

  useEffect(() => {
    setCanRecord(!!navigator.mediaDevices?.getUserMedia && "MediaRecorder" in window);
    return () => {
      recognition.current?.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
      clips.forEach((clip) => URL.revokeObjectURL(clip.url));
    };
    // Audio URLs are session-only and revoked when leaving the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    if (!parsed) return null;
    return parsed.entries.reduce<Record<string, number>>((acc, entry) => {
      acc[entry.status] = (acc[entry.status] ?? 0) + 1;
      return acc;
    }, {});
  }, [parsed]);

  const save = (text = draft, nextSummary = summary) => {
    if (!text.trim()) return;
    const id = savedId ?? crypto.randomUUID();
    const entry: DiaryEntry = { id, date: nightKey(new Date()), text: text.trim(), summary: nextSummary.trim(), updatedAt: new Date().toISOString() };
    const rest = diaries.filter((item) => item.id !== id);
    onDiaries([entry, ...rest].slice(0, 30));
    setSavedId(id);
    setNotice("日记已保存在本机");
  };

  const organize = () => {
    if (!draft.trim()) return;
    const result = parseJournal(draft);
    setParsed(result);
    setSummary(result.summary);
    onApply(result);
    onCandidates(result.flowerCandidates);
    save(draft, result.summary);
    setNotice(`已整理 ${result.activities.length} 项；不想做和不确定不会自动改动原计划`);
  };

  const stop = () => {
    recognition.current?.stop();
    recognition.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setRecording(false);
  };

  const start = async () => {
    setNotice(null);
    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) {
      setNotice("这个浏览器不能录音，仍可直接输入文字");
      return;
    }
    try {
      baseDraft.current = draft.trim();
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks.current = [];
      const media = new MediaRecorder(stream.current);
      recorder.current = media;
      media.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      media.onstop = () => {
        const blob = new Blob(chunks.current, { type: media.mimeType || "audio/webm" });
        if (blob.size) {
          const url = URL.createObjectURL(blob);
          setClips((current) => [...current, { id: crypto.randomUUID(), url }]);
        }
      };
      media.start();
      setRecording(true);

      const speechWindow = window as typeof window & {
        SpeechRecognition?: RecognitionConstructor;
        webkitSpeechRecognition?: RecognitionConstructor;
      };
      const Ctor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (!Ctor) {
        setNotice("正在录音；此浏览器没有语音转写，可在停止后手动补写");
        return;
      }
      const rec = new Ctor();
      recognition.current = rec;
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = document.documentElement.lang === "en" ? "en-US" : "zh-CN";
      rec.onresult = (event) => {
        let finalText = "";
        let interim = "";
        for (const result of event.results) {
          if (result.isFinal) finalText += result[0].transcript;
          else interim += result[0].transcript;
        }
        setDraft([baseDraft.current, finalText, interim].filter(Boolean).join("\n"));
      };
      rec.onerror = (event) => {
        setNotice(event.error === "not-allowed" ? "未获得转写权限；录音仍可停止后手动补写" : "转写中断了；录音和已有文字仍保留");
      };
      try {
        rec.start();
      } catch {
        setNotice("正在录音；转写未启动，可停止后手动补写");
      }
    } catch {
      setNotice("没有获得麦克风权限，未开始录音；可以直接输入文字");
      stop();
    }
  };

  const copyForNotion = async () => {
    const latest = diaries[0];
    const text = latest ? `${latest.text}\n\n摘要：${latest.summary}` : `${draft}\n\n摘要：${summary}`;
    try {
      await navigator.clipboard.writeText(text);
      setNotice("已复制；可手动粘贴到你已授权的 Notion 页面");
    } catch {
      setNotice("复制失败，请使用页面底部的 JSON 导出");
    }
  };

  return (
    <div className="surface flex flex-col gap-3 p-4">
      <div className="rounded-2xl bg-gold-soft/60 px-3 py-2 text-xs leading-5 text-gold-foreground">
        录音仅在本页暂存，刷新后不保留；文字只保存本机。浏览器转写可能把音频交给浏览器服务商处理，请先说非敏感内容。此版不调用付费 AI，Lovable 不收取语音或整理费用；浏览器服务商政策以其说明为准。
      </div>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={4}
        aria-label="语音日记原文"
        placeholder="例如：今晚冥想30分钟、精油按摩、唱诵八大咒、给植物浇水。也可以说今天做了什么、不想做什么。"
        className="w-full resize-y rounded-2xl border border-input bg-background px-3 py-3 text-[15px] leading-7 placeholder:text-muted-foreground/70"
      />
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => void (recording ? stop() : start())}
          className={cn("h-11 rounded-full text-sm", recording ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground")}
        >
          {recording ? "停止并保留" : canRecord ? "开始 / 追加录音" : "浏览器不支持录音"}
        </button>
        <button onClick={organize} disabled={!draft.trim()} className="h-11 rounded-full bg-tea-soft text-sm disabled:opacity-40">
          整理日记并预选
        </button>
      </div>
      {recording && <p className="text-center text-xs text-muted-foreground" role="status">正在录音与转写；再次追加会接着现有原文</p>}
      {counts && (
        <div className="flex flex-wrap gap-1.5" aria-label="日记状态识别结果">
          {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((key) => (
            <span key={key} className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
              {STATUS_LABEL[key]} {counts[key] ?? 0}
            </span>
          ))}
        </div>
      )}
      <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        可编辑摘要 · 本机规则整理，不是生成式 AI
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={2}
          className="resize-y rounded-xl border border-input bg-background px-3 py-2 text-sm leading-6 text-foreground"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => save()} disabled={!draft.trim()} className="h-10 rounded-full bg-muted text-sm disabled:opacity-40">保存原文与摘要</button>
        <button onClick={() => void copyForNotion()} className="h-10 rounded-full bg-muted text-sm">复制到 Notion</button>
      </div>
      <p className="text-[11px] leading-5 text-muted-foreground">Notion：未连接、未授权、不会自动上传。真实授权、同步前确认和去重尚未接通。</p>
      {clips.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">本次打开页面的录音（共 {clips.length} 段）</p>
          {clips.map((clip, index) => <audio key={clip.id} src={clip.url} controls className="h-10 w-full" aria-label={`录音 ${index + 1}`} />)}
        </div>
      )}
      {notice && <p className="text-xs leading-5 text-muted-foreground" role="status">{notice}</p>}
    </div>
  );
}
