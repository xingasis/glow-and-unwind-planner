export interface PlanItem {
  id: string;
  minutes: number;
  parallel: boolean;
}
export interface Slot {
  id: string;
  finish: Date;
  waitMin: number;
  parallelWith: string | null;
}
export interface Schedule {
  slots: Record<string, Slot>;
  meditationFinish: Date | null;
  end: Date;
}

/**
 * Sequential plan. A parallel item runs alongside the previous sequential item,
 * so a block lasts as long as its longest member. IBKR waits for market open.
 * Meditation (if chosen) always closes the evening.
 */
export function buildSchedule(
  items: PlanItem[],
  now: Date,
  meditationMin: number | null,
  ibkrOpen: Date | null,
  canParallel: (id: string) => boolean,
): Schedule {
  let cursor = now.getTime();
  let block: { start: number; end: number; id: string } | null = null;
  const slots: Record<string, Slot> = {};
  for (const it of items) {
    const dur = it.minutes * 60000;
    if (it.parallel && canParallel(it.id) && block) {
      const fin = block.start + dur;
      block.end = Math.max(block.end, fin);
      cursor = block.end;
      slots[it.id] = { id: it.id, finish: new Date(fin), waitMin: 0, parallelWith: block.id };
      continue;
    }
    let start = cursor;
    let wait = 0;
    if (it.id === "ibkr" && ibkrOpen && ibkrOpen.getTime() > cursor) {
      start = ibkrOpen.getTime();
      wait = Math.round((start - cursor) / 60000);
    }
    const fin = start + dur;
    block = { start, end: fin, id: it.id };
    cursor = fin;
    slots[it.id] = { id: it.id, finish: new Date(fin), waitMin: wait, parallelWith: null };
  }
  const medFin = meditationMin ? cursor + meditationMin * 60000 : null;
  return {
    slots,
    meditationFinish: medFin ? new Date(medFin) : null,
    end: new Date(medFin ?? cursor),
  };
}
