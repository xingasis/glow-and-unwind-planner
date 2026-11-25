/** Offset (minutes) of a time zone from UTC at a given instant, via Intl. */
export function tzOffsetMinutes(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second"));
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

export interface MarketInfo {
  open: Date;
  dst: boolean;
  weekend: boolean;
}

/** US regular session opens 09:30 America/New_York. Holidays are NOT checked. */
export function usMarketOpen(now: Date): MarketInfo {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(now);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const y = Number(g("year"));
  const m = Number(g("month"));
  const d = Number(g("day"));
  const guess = new Date(Date.UTC(y, m - 1, d, 14, 0));
  const off = tzOffsetMinutes("America/New_York", guess);
  const open = new Date(Date.UTC(y, m - 1, d, 9, 30) - off * 60000);
  const wd = g("weekday");
  return { open, dst: off === -240, weekend: wd === "Sat" || wd === "Sun" };
}

export function hhmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
