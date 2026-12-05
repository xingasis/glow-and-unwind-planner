import { tr } from "@/lib/evening/i18n";
import { useEffect, useState } from "react";

import { READING } from "@/lib/evening/reading";
import { cn } from "@/lib/utils";
import { DailyBook } from "./DailyBook";

function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function ReadingCards() {
  const [pick, setPick] = useState<number[]>(() => READING.map(() => 0));
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [tts, setTts] = useState(false);

  useEffect(() => {
    const day = Math.floor(Date.now() / 86400000);
    setPick(READING.map((c, i) => (day + i) % c.variants.length));
    setTts(canSpeak());
    return () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (i: number, text: string) => {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking === i) {
      setSpeaking(null);
      return;
    }
    const en = document.documentElement.lang === "en";
    const u = new SpeechSynthesisUtterance(en ? tr(text) : text);
    u.lang = en ? "en-US" : "zh-CN";
    u.rate = 0.85;
    u.pitch = 1;
    const zh = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(en ? "en" : "zh"));
    if (zh) u.voice = zh;
    u.onend = () => setSpeaking((x) => (x === i ? null : x));
    u.onerror = () => setSpeaking((x) => (x === i ? null : x));
    setSpeaking(i);
    synth.speak(u);
  };

  return (
    <div className="flex flex-col gap-3">
      <DailyBook />
      {READING.map((card, i) => {
        const v = card.variants[pick[i] ?? 0] ?? card.variants[0];
        if (!v) return null;
        const on = speaking === i;
        return (
          <article key={card.theme} className="surface p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs tracking-[0.2em] text-gold-foreground">{card.theme}</p>
                <h3 className="mt-2 font-display text-xl">{v.title}</h3>
              </div>
              {tts && (
                <button
                  onClick={() => speak(i, `${v.title}。${v.body}`)}
                  aria-pressed={on}
                  aria-label={on ? "停止朗读" : `朗读：${v.title}`}
                  className={cn(
                    "flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm transition-colors",
                    on ? "bg-primary text-primary-foreground" : "bg-tea-soft text-foreground",
                  )}
                >
                  <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M4 10v4h3l4 3V7L7 10H4Z" />
                    {on ? <path d="M16 9v6M19 9v6" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
                  </svg>
                  {on ? "停止" : "朗读"}
                </button>
              )}
            </div>
            <p className="mt-3 text-[15px] leading-8 text-foreground/85">{v.body}</p>
            <p className="mt-3 border-l-2 border-gold/60 pl-3 text-xs leading-5 text-muted-foreground">
              出处：{v.source}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">编辑转述 · 非原文引用</p>
              <button
                onClick={() => {
                  if (on) window.speechSynthesis.cancel();
                  setSpeaking(null);
                  setPick((p) => p.map((x, j) => (j === i ? (x + 1) % card.variants.length : x)));
                }}
                className="h-10 rounded-full px-3 text-sm text-muted-foreground"
              >
                换一篇
              </button>
            </div>
          </article>
        );
      })}
      <p className="px-1 text-xs leading-6 text-muted-foreground">
        这些是内置示例，未连接你的私人书库；出处章节未经原书逐本核对，仅作编辑线索。朗读使用手机自带的中文语音。
      </p>
    </div>
  );
}
