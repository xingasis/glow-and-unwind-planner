import { describe, expect, it } from "vitest";
import { parseJournal } from "@/lib/evening/journal";

describe("English journal", () => {
  it("preselects known activities with spoken minutes and keeps unknown ones as temporary", () => {
    const r = parseJournal("Tonight I want to meditate 20 minutes, oil massage and water the plants");
    const byKey = Object.fromEntries(r.activities.map((a) => [a.key, a]));
    expect(byKey["meditation"]?.minutes).toBe(20);
    expect(byKey["oil"]?.status).toBe("want");
    expect(r.activities.some((a) => a.custom && /water the plants/i.test(a.name))).toBe(true);
  });
  it("marks skipped items", () => {
    const r = parseJournal("I don't want to do the moxa tonight");
    expect(r.activities.find((a) => a.id === "moxa")?.status).toBe("skip");
  });
});
