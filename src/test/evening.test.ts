import { describe, expect, it } from "vitest";

import { getActivity } from "@/lib/evening/data";
import { usMarketOpen } from "@/lib/evening/market";
import { buildSchedule, type PlanItem } from "@/lib/evening/schedule";

const item = (id: string, minutes: number, parallel = false): PlanItem => ({ id, minutes, parallel });

describe("US market open", () => {
  it("is 13:30 UTC (21:30 Singapore) during US daylight time", () => {
    expect(usMarketOpen(new Date("2026-07-15T12:00:00Z")).open.toISOString()).toBe("2026-07-15T13:30:00.000Z");
  });
  it("is 14:30 UTC (22:30 Singapore) during US standard time", () => {
    expect(usMarketOpen(new Date("2026-01-14T12:00:00Z")).open.toISOString()).toBe("2026-01-14T14:30:00.000Z");
  });
});

describe("overlap-aware schedule", () => {
  const start = new Date("2026-07-15T22:00:00+08:00");

  it("reading 30 + moxa 30 + massage 15 together ends at 22:30", () => {
    const s = buildSchedule([item("book", 30), item("moxa", 30, true), item("massager", 15, true)], start, null, null);
    expect(s.slots["book"]?.finish.toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })).toBe("22:30");
    expect(s.end.getTime() - start.getTime()).toBe(30 * 60000);
  });

  it("the same three serial activities take 75 minutes and end at 23:15", () => {
    const s = buildSchedule([item("book", 30), item("moxa", 30), item("massager", 15)], start, null, null);
    expect(s.slots["massager"]?.finish.toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })).toBe("23:15");
    expect(s.end.getTime() - start.getTime()).toBe(75 * 60000);
  });

  it("parallel items never add time, even when longer", () => {
    const s = buildSchedule([item("book", 10), item("moxa", 30, true), item("massager", 45, true)], start, null, null);
    expect(s.end.getTime() - start.getTime()).toBe(10 * 60000);
  });

  it("a leading parallel item adds no time", () => {
    const s = buildSchedule([item("moxa", 30, true), item("wash", 5)], start, null, null);
    expect(s.end.getTime() - start.getTime()).toBe(5 * 60000);
  });

  it("done items no longer add time", () => {
    const s = buildSchedule([item("shower", 15), item("wash", 5)], start, null, null, ["shower"]);
    expect(s.end.getTime() - start.getTime()).toBe(5 * 60000);
  });

  it("recomputes immediately after reorder and duration changes", () => {
    const original = [item("book", 30), item("moxa", 30, true), item("massager", 15, true)];
    const changed = [item("massager", 45, true), item("book", 5), item("moxa", 30, true)];
    expect(buildSchedule(original, start, null, null).end.getTime() - start.getTime()).toBe(30 * 60000);
    expect(buildSchedule(changed, start, null, null).end.getTime() - start.getTime()).toBe(5 * 60000);
  });

  it("IBKR waits for market open and shows the wait", () => {
    const now = new Date("2026-07-15T12:00:00Z");
    const s = buildSchedule([item("ibkr", 20)], now, 30, new Date("2026-07-15T13:30:00Z"));
    expect(s.slots["ibkr"]?.waitMin).toBe(90);
    expect(s.end.toISOString()).toBe("2026-07-15T14:20:00.000Z");
  });
});

describe("new permanent activities", () => {
  it("chant defaults to 8 minutes", () => {
    expect(getActivity("chant")?.minutes).toBe(8);
  });
  it("moxa and massage default to parallel for newly added items", () => {
    expect(getActivity("moxa")?.defaultParallel).toBe(true);
    expect(getActivity("massager")?.defaultParallel).toBe(true);
  });
});
