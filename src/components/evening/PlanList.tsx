import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";

import { getActivity } from "@/lib/evening/data";
import { hhmm } from "@/lib/evening/market";
import type { PlanItem, Schedule } from "@/lib/evening/schedule";
import { cn } from "@/lib/utils";

interface Props {
  items: PlanItem[];
  schedule: Schedule | null;
  done: string[];
  onChange: (items: PlanItem[]) => void;
  onToggleDone: (id: string) => void;
  onSkip: (id: string) => void;
}

const PARTICLES = [
  [-30, -50], [20, -70], [50, -40], [70, -80], [-10, -90], [40, -100], [80, -30], [0, -60],
] as const;

export function PlanList({ items, schedule, done, onChange, onToggleDone, onSkip }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [leaving, setLeaving] = useState<string | null>(null);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    onChange(arrayMove(items, from, to));
  };
  const move = (idx: number, dir: -1 | 1) => {
    const to = idx + dir;
    if (to < 0 || to >= items.length) return;
    onChange(arrayMove(items, idx, to));
  };
  const patch = (id: string, p: Partial<PlanItem>) =>
    onChange(items.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const skip = (id: string) => {
    if (leaving) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(id);
    window.setTimeout(() => {
      setLeaving(null);
      onSkip(id);
    }, reduced ? 220 : 720);
  };

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
        今晚很空，也很好。可以从下方活动库挑一两件。
      </p>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ol className="flex flex-col gap-3">
          {items.map((it, idx) => (
            <Row
              key={it.id}
              item={it}
              index={idx}
              total={items.length}
              finish={schedule?.slots[it.id]?.finish ?? null}
              wait={schedule?.slots[it.id]?.waitMin ?? 0}
              parallelWith={schedule?.slots[it.id]?.parallelWith ?? null}
              done={done.includes(it.id)}
              leaving={leaving === it.id}
              onMove={(d) => move(idx, d)}
              onPatch={(p) => patch(it.id, p)}
              onDone={() => onToggleDone(it.id)}
              onSkip={() => skip(it.id)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function Row(p: {
  item: PlanItem;
  index: number;
  total: number;
  finish: Date | null;
  wait: number;
  parallelWith: string | null;
  done: boolean;
  leaving: boolean;
  onMove: (d: -1 | 1) => void;
  onPatch: (x: Partial<PlanItem>) => void;
  onDone: () => void;
  onSkip: () => void;
}) {
  const a = getActivity(p.item.id);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: p.item.id });
  if (!a) return null;
  const canParallel = !!a.parallelOk && p.index > 0;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10")}
    >
      <div
        className={cn(
          "surface px-3 py-2.5 transition-[box-shadow,background-color] duration-300",
          isDragging && "shadow-glow",
          p.done && "bg-tea-soft",
          p.leaving && "animate-drift",
        )}
      >
        <div className="flex items-center gap-2">
          <button
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`拖动排序：${a.name}`}
            className="-ml-1 flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-muted-foreground active:cursor-grabbing active:bg-muted"
          >
            <svg width="14" height="20" viewBox="0 0 14 20" aria-hidden fill="currentColor">
              {[3, 10, 17].map((y) => (
                <g key={y}>
                  <circle cx="4" cy={y} r="1.6" />
                  <circle cx="10" cy={y} r="1.6" />
                </g>
              ))}
            </svg>
          </button>
          <button
            onClick={p.onDone}
            aria-pressed={p.done}
            aria-label={p.done ? `${a.name}：已完成，点按取消` : `标记 ${a.name} 完成`}
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
              p.done ? "border-tea bg-tea text-primary-foreground" : "border-border",
            )}
          >
            {p.done && (
              <svg width="11" height="11" viewBox="0 0 14 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 7.5 6 10l5-6" />
              </svg>
            )}
          </button>
          <div className="min-w-0 flex-1">
            <p className={cn("font-display text-base leading-snug", p.done && "text-muted-foreground line-through decoration-1")}>
              {a.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {p.item.minutes} 分钟
              {p.parallelWith && ` · 与${getActivity(p.parallelWith)?.name ?? ""}同时`}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-lg tabular-nums leading-tight text-foreground">{p.finish ? hhmm(p.finish) : "--:--"}</p>
            <p className="text-[11px] text-muted-foreground">预计完成</p>
          </div>
        </div>

        {(p.wait > 0 || a.options || canParallel) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 pl-[4.25rem]">
            {p.wait > 0 && (
              <span className="rounded-full bg-gold-soft px-3 py-1 text-xs text-gold-foreground">
                等待开盘 {p.wait} 分钟
              </span>
            )}
            {a.options?.map((m) => (
              <button
                key={m}
                onClick={() => p.onPatch({ minutes: m })}
                aria-pressed={p.item.minutes === m}
                className={cn(
                  "h-9 min-w-11 rounded-full px-3 text-xs transition-colors",
                  p.item.minutes === m ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {m}′
              </button>
            ))}
            {canParallel && (
              <button
                onClick={() => p.onPatch({ parallel: !p.item.parallel })}
                aria-pressed={p.item.parallel}
                className={cn(
                  "h-9 rounded-full px-3 text-xs transition-colors",
                  p.item.parallel ? "bg-tea text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {p.item.parallel ? "并行中" : "与上一项并行"}
              </button>
            )}
          </div>
        )}

        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={() => p.onMove(-1)}
            disabled={p.index === 0}
            aria-label={`上移 ${a.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground disabled:opacity-35"
          >
            ↑
          </button>
          <button
            onClick={() => p.onMove(1)}
            disabled={p.index === p.total - 1}
            aria-label={`下移 ${a.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground disabled:opacity-35"
          >
            ↓
          </button>
          <button
            onClick={p.onSkip}
            className="ml-auto h-11 rounded-full bg-gold-soft px-6 text-sm font-medium text-gold-foreground transition-transform active:scale-95"
          >
            今晚不做
          </button>
        </div>
      </div>
      {p.leaving && (
        <div aria-hidden className="pointer-events-none absolute bottom-6 right-12">
          {PARTICLES.map(([dx, dy], i) => (
            <span
              key={i}
              className="animate-particle absolute h-1.5 w-1.5 rounded-full bg-gold"
              style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px`, animationDelay: `${i * 30}ms` }}
            />
          ))}
        </div>
      )}
    </li>
  );
}
