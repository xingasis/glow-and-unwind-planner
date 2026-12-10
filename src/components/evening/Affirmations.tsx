import { tr, type Lang } from "@/lib/evening/i18n";
import { useEffect, useState } from "react";

import { affirmationBatch, type Affirmation } from "@/lib/evening/journal";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  lang: Lang;
  items: Affirmation[];
  selected: string[];
  planned: boolean;
  onChange: (items: Affirmation[]) => void;
  onSelected: (ids: string[]) => void;
  onAddActivity: () => void;
}

export function Affirmations({ lang, items, selected, planned, onChange, onSelected, onAddActivity }: Props) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("温柔的力量");
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [batch, setBatch] = useState(0);
  const visible = affirmationBatch(items, batch);

  useEffect(() => {
    setCanSpeak("speechSynthesis" in window);
    return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, []);

  const add = () => {
    if (!text.trim()) return;
    const item = { id: crypto.randomUUID(), text: text.trim(), category: category.trim() || "温柔的力量" };
    onChange([...items, item]);
    setText("");
  };
  const patch = (id: string, value: Partial<Affirmation>) => onChange(items.map((a) => (a.id === id ? { ...a, ...value } : a)));
  const toggle = (id: string) => onSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const speak = () => {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const chosen = items.filter((item) => selected.includes(item.id));
    if (!chosen.length) return;
    window.speechSynthesis.cancel();
    chosen.forEach((item, index) => {
      const utterance = new SpeechSynthesisUtterance(item.text);
      const en = lang === "en";
      if (en) utterance.text = tr(item.text);
      utterance.lang = en || item.text === "Relax but alert" ? "en-US" : "zh-CN";
      utterance.rate = 0.82;
      if (index === chosen.length - 1) {
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
      }
      window.speechSynthesis.speak(utterance);
    });
    setSpeaking(true);
  };

  return (
    <div className="surface flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">建议每晚选 3–5 句 · 当前 {selected.length} 句</p>
        <button onClick={speak} disabled={!canSpeak || !selected.length} className={cn("h-10 rounded-full px-4 text-sm disabled:opacity-40", speaking ? "bg-primary text-primary-foreground" : "bg-tea-soft")}>
          {speaking ? "停止朗读" : "朗读所选"}
        </button>
      </div>
      <ul className="flex flex-col gap-2">
        {visible.map((item) => {
          const on = selected.includes(item.id);
          return (
            <li key={item.id} className={cn("rounded-2xl p-2", on ? "bg-tea-soft" : "bg-muted/65")}>
              <div className="flex items-center gap-2">
                <button onClick={() => toggle(item.id)} aria-pressed={on} aria-label={`${on ? "取消" : "选择"}：${item.text}`} className={cn("h-10 w-10 shrink-0 rounded-full text-lg", on ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>
                  {on ? "✓" : "○"}
                </button>
                <textarea rows={3} value={lang === "en" ? tr(item.text) : item.text} onChange={(e) => patch(item.id, { text: e.target.value })} aria-label="编辑积极暗示" className="min-w-0 flex-1 resize-none rounded-xl bg-card px-3 py-2 text-sm leading-6" />
                <button onClick={() => { onChange(items.filter((a) => a.id !== item.id)); onSelected(selected.filter((id) => id !== item.id)); }} className="h-10 shrink-0 px-1 text-xs text-muted-foreground" aria-label={`删除：${item.text}`}>删除</button>
              </div>
              <input value={lang === "en" ? tr(item.category) : item.category} onChange={(e) => patch(item.id, { category: e.target.value })} aria-label={`分类：${item.text}`} className="ml-12 h-7 w-[calc(100%-3rem)] rounded-lg bg-transparent px-2 text-[11px] text-muted-foreground" />
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-[1fr_7rem] gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="写一句自己的话" aria-label="新增积极暗示" className="h-11 min-w-0 rounded-full border border-input bg-background px-4 text-sm" />
        <input value={lang === "en" ? tr(category) : category} onChange={(e) => setCategory(e.target.value)} aria-label="新增语句分类" className="h-11 min-w-0 rounded-full border border-input bg-background px-3 text-xs" />
      </div>
      <button onClick={add} disabled={!text.trim()} className="h-10 rounded-full bg-muted text-sm disabled:opacity-40">收进我的暗示库</button>
      <button onClick={onAddActivity} className="h-11 rounded-full bg-gold-soft text-sm text-gold-foreground">{planned ? "积极暗示已在今晚 · 再点可移除" : "加入今晚 · 5 分钟"}</button>
      <p className="text-[11px] leading-5 text-muted-foreground">初始语句来自你的原文或本应用原创，未伪造书籍引用。朗读使用设备语音；录制自己的声音留待以后。</p>
      <Button variant="ghost" disabled={items.length <= 6} onClick={() => setBatch((current) => current + 1)} className="h-11 rounded-full text-muted-foreground">
        <RefreshCw aria-hidden="true" />换一批
      </Button>
    </div>
  );
}
