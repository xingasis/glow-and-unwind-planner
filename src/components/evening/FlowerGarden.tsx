import { useState } from "react";

import type { Flower } from "@/lib/evening/journal";
import { cn } from "@/lib/utils";

interface Props {
  flowers: Flower[];
  onChange: (flowers: Flower[]) => void;
}

export function FlowerGarden({ flowers, onChange }: Props) {
  const [text, setText] = useState("");
  const add = () => {
    const value = text.trim();
    if (!value) return;
    onChange([...flowers, { id: crypto.randomUUID(), text: value, lit: false }]);
    setText("");
  };
  const patch = (id: string, value: Partial<Flower>) => onChange(flowers.map((f) => (f.id === id ? { ...f, ...value } : f)));

  return (
    <div className="surface flex flex-col gap-3 p-4">
      <p className="text-xs leading-5 text-muted-foreground">具体肯定休息、边界、自我照顾和成就。灰色花朵由你亲手点亮；不排名，也没有最低数量。</p>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") add(); }}
          placeholder="例如：累时允许自己休息"
          aria-label="新增小红花"
          className="h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-sm"
        />
        <button onClick={add} disabled={!text.trim()} className="h-11 shrink-0 rounded-full bg-tea-soft px-4 text-sm disabled:opacity-40">添一朵</button>
      </div>
      {flowers.length === 0 ? (
        <p className="py-2 text-center text-sm text-muted-foreground">日记提取的候选会放在这里，等你确认后点亮。</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {flowers.map((flower) => (
            <li key={flower.id} className="flex items-center gap-2 rounded-2xl bg-muted/70 p-2">
              <button
                onClick={() => patch(flower.id, { lit: !flower.lit })}
                aria-pressed={flower.lit}
                aria-label={flower.lit ? `取消点亮：${flower.text}` : `点亮小红花：${flower.text}`}
                className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors", flower.lit ? "bg-blossom-soft text-blossom" : "bg-card text-muted-foreground/45")}
              >
                <svg viewBox="0 0 40 40" className={cn("h-8 w-8", flower.lit && "animate-bloom")} aria-hidden fill="currentColor">
                  <path d="M20 17C8 15 8 4 14 4s7 7 6 13Zm1 1C22 7 31 5 33 11s-6 9-12 7Zm-1 2c10 0 14 9 8 12s-10-5-8-12Zm-2 0c1 10-7 15-11 10s4-11 11-10Zm1-2C9 22 3 15 8 11s11 3 11 7Z" />
                  <circle cx="20" cy="20" r="4" className="text-gold" fill="currentColor" />
                </svg>
              </button>
              <input
                value={flower.text}
                onChange={(e) => patch(flower.id, { text: e.target.value })}
                aria-label="编辑小红花内容"
                className="h-10 min-w-0 flex-1 rounded-xl bg-card px-3 text-sm"
              />
              <button onClick={() => onChange(flowers.filter((f) => f.id !== flower.id))} className="h-10 shrink-0 rounded-full px-2 text-xs text-muted-foreground" aria-label={`删除小红花：${flower.text}`}>删除</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
