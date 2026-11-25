import { useEffect, useState } from "react";

import { READING } from "@/lib/evening/reading";
import { cn } from "@/lib/utils";

export function ReadingCards() {
  const [pick, setPick] = useState<number[]>(() => READING.map(() => 0));
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const day = Math.floor(Date.now() / 86400000);
    setPick(READING.map((c, i) => (day + i) % c.variants.length));
  }, []);

  return (
    <div className="flex flex-col gap-3">
      {READING.map((card, i) => {
        const v = card.variants[pick[i] ?? 0] ?? card.variants[0];
        if (!v) return null;
        const isOpen = open === i;
        return (
          <article key={card.theme} className="surface p-5">
            <p className="text-xs tracking-[0.2em] text-gold-foreground">{card.theme}</p>
            <h3 className="mt-2 font-display text-xl">{v.title}</h3>
            <p className={cn("mt-3 text-[15px] leading-8 text-foreground/85", !isOpen && "line-clamp-2")}>{v.body}</p>
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="h-10 rounded-full bg-muted px-4 text-sm"
              >
                {isOpen ? "收起" : "展开"}
              </button>
              <button
                onClick={() => setPick((p) => p.map((x, j) => (j === i ? (x + 1) % card.variants.length : x)))}
                className="h-10 rounded-full px-4 text-sm text-muted-foreground"
              >
                换一篇
              </button>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">编辑转述 · 依据主题整理，并非原文引用</p>
          </article>
        );
      })}
      <p className="px-1 text-xs leading-6 text-muted-foreground">
        这些是内置示例，未连接你的私人书库。
      </p>
    </div>
  );
}
