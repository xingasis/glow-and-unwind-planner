import type { PlanItem } from "./schedule";

/** Lower index = let go first. Washing & basics are kept longest; meditation is never suggested. */
const LET_GO_ORDER = ["music", "oil", "moxa", "beauty", "massager", "guasha", "calligraphy", "journal", "book", "ibkr", "skincare", "shower", "wash"];

/**
 * Suggest the fewest gentle cuts that bring the evening back within bedtime.
 * Parallel items save no time, so they're never suggested; done items stay.
 */
export function suggestDrops(plan: PlanItem[], overMin: number, done: string[] = []): string[] {
  if (overMin <= 0) return [];
  const cands = plan
    .filter((p) => !p.parallel && !done.includes(p.id))
    .sort((a, b) => rank(a.id) - rank(b.id));
  const out: string[] = [];
  let saved = 0;
  for (const c of cands) {
    if (saved >= overMin) break;
    out.push(c.id);
    saved += c.minutes;
  }
  return out;
}
const rank = (id: string) => {
  const i = LET_GO_ORDER.indexOf(id);
  return i < 0 ? 0 : i;
};
