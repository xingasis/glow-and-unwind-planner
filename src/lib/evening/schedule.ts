export interface PlanItem {
  id: string;
  minutes: number;
  parallel: boolean;
  /** Temporary voice/text items keep their own name and never enter ACTIVITIES. */
  name?: string;
  custom?: boolean;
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
 * Sequential plan with overlapping groups. A parallel item starts with the
 * current group (not with one named activity); the group ends at its longest
 * member. A parallel first item starts at `now`, so it is never dropped.
 * IBKR starts no earlier than market open. Meditation remains optional and last.
 */
export function buildSchedule(
  items: PlanItem[],
  now: Date,
  meditationMin: number | null,
  ibkrOpen: Date | null,
): Schedule {
  let cursor = now.getTime();
  let block: { start: number; end: number; id: string } | null = null;
  const slots: Record<string, Slot> = {};

  for (const it of items) {
    const minutes = Number.isFinite(it.minutes) ? Math.max(0, it.minutes) : 0;
    const dur = minutes * 60000;
    const group: { start: number; end: number; id: string } | null = block;
    const joining: boolean = it.parallel && group !== null;
    let start: number = joining && group ? group.start : cursor;
    let wait = 0;

    if (it.id === "ibkr" && ibkrOpen && ibkrOpen.getTime() > start) {
      start = ibkrOpen.getTime();
      wait = Math.max(0, Math.round((start - (joining && group ? group.start : cursor)) / 60000));
    }

    const fin = start + dur;
    if (joining && group) {
      slots[it.id] = { id: it.id, finish: new Date(fin), waitMin: wait, parallelWith: group.id };
      group.end = Math.max(group.end, fin);
      cursor = group.end;
    } else {
      block = { start, end: fin, id: it.id };
      cursor = fin;
      slots[it.id] = { id: it.id, finish: new Date(fin), waitMin: wait, parallelWith: null };
    }
  }

  const medFin = meditationMin ? cursor + meditationMin * 60000 : null;
  return {
    slots,
    meditationFinish: medFin ? new Date(medFin) : null,
    end: new Date(medFin ?? cursor),
  };
}
