import { describe, expect, it } from "vitest";

import { usMarketOpen } from "@/lib/evening/market";
import { buildSchedule } from "@/lib/evening/schedule";

const canPar = (id: string) => ["music", "massager", "moxa"].includes(id);

describe("US market open", () => {
  it("is 13:30 UTC (21:30 Singapore) during US daylight time", () => {
    expect(usMarketOpen(new Date("2026-07-15T12:00:00Z")).open.toISOString()).toBe("2026-07-15T13:30:00.000Z");
  });
  it("is 14:30 UTC (22:30 Singapore) during US standard time", () => {
    expect(usMarketOpen(new Date("2026-01-14T12:00:00Z")).open.toISOString()).toBe("2026-01-14T14:30:00.000Z");
  });
});

describe("schedule", () => {
  const now = new Date("2026-07-15T12:00:00Z");
  it("parallel block ends at its longest item", () => {
    const s = buildSchedule(
      [
        { id: "book", minutes: 10, parallel: false },
        { id: "moxa", minutes: 30, parallel: true },
      ],
      now, null, null, canPar,
    );
    expect(s.end.getTime() - now.getTime()).toBe(30 * 60000);
  });
  it("IBKR waits for market open and shows the wait", () => {
    const s = buildSchedule([{ id: "ibkr", minutes: 20, parallel: false }], now, 30, new Date("2026-07-15T13:30:00Z"), canPar);
    expect(s.slots["ibkr"]?.waitMin).toBe(90);
    expect(s.end.toISOString()).toBe("2026-07-15T14:20:00.000Z");
  });
});
