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
 * current group and never extends the evening; done items take no time.
 * IBKR starts no earlier than market open. Meditation remains optional and last.
 */
export function buildSchedule(
  items: PlanItem[],
  now: Date,
  meditationMin: number | null,
  ibkrOpen: Date | null,
  done: string[] = [],
): Schedule {
  let cursor = now.getTime();
  let block: { start: number; end: number; id: string } | null = null;
  const slots: Record<string, Slot> = {};

  for (const it of items) {
    if (done.includes(it.id)) {
      // Already done: takes no more time tonight.
      slots[it.id] = { id: it.id, finish: new Date(cursor), waitMin: 0, parallelWith: null };
      continue;
    }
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
      // Parallel items overlap the current group and never add time.
    } else if (it.parallel) {
      // A parallel item with no group yet runs alongside whatever comes next.
      slots[it.id] = { id: it.id, finish: new Date(fin), waitMin: wait, parallelWith: null };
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
