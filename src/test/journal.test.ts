import { describe, expect, it } from "vitest";

import { DEFAULT_AFFIRMATIONS, EASTERN_AFFIRMATIONS, parseJournal } from "@/lib/evening/journal";
import { STORAGE_KEY, defaults, loadSaved, nightKey, persist } from "@/lib/evening/storage";

describe("local voice journal extraction", () => {
  it("extracts meditation 30, oil, chant and a 5-minute temporary watering item", () => {
    const result = parseJournal("今晚冥想30分钟、精油按摩、唱诵八大咒、给植物浇水");
    const wanted = result.activities.filter((a) => a.status === "want");
    expect(wanted.find((a) => a.id === "meditation")?.minutes).toBe(30);
    expect(wanted.find((a) => a.id === "oil")?.minutes).toBe(10);
    expect(wanted.find((a) => a.id === "chant")?.minutes).toBe(8);
    expect(wanted.find((a) => a.custom)).toMatchObject({ name: "给植物浇水", minutes: 5 });
  });

  it("distinguishes done, wanted, skipped and uncertain activities", () => {
    const result = parseJournal("今天完成了基础护肤。今晚想做纸书15分钟。今晚不做音乐。也许做艾灸仪");
    expect(result.activities.find((a) => a.id === "skincare")?.status).toBe("done");
    expect(result.activities.find((a) => a.id === "book")).toMatchObject({ status: "want", minutes: 15, explicitMinutes: true });
    expect(result.activities.find((a) => a.id === "music")?.status).toBe("skip");
    expect(result.activities.find((a) => a.id === "moxa")?.status).toBe("unsure");
  });

  it("offers specific self-care flower candidates without lighting them", () => {
    const result = parseJournal("今天累的时候允许自己休息，也表达了真实需求");
    expect(result.flowerCandidates).toContain("累的时候，允许自己休息");
    expect(result.flowerCandidates).toContain("表达真实的需求，也温柔地守住边界");
  });
});

describe("V1 local data remains compatible", () => {
  it("places Relax but alert and I stand with myself before the eastern reflections", () => {
    const saved = defaults(new Date("2026-12-10T12:00:00Z"));
    expect(saved.affirmations.slice(0, 8).map((item) => item.id)).toEqual(["aff-6", "aff-4", ...EASTERN_AFFIRMATIONS.map((item) => item.id)]);
  });

  it("updates an existing library once without overwriting edits, picks or deleted entries", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    const old = defaults(now);
    delete old.affirmationEdition;
    old.affirmations = DEFAULT_AFFIRMATIONS.filter((item) => !item.id.startsWith("aff-dao") && !item.id.startsWith("aff-buddhist") && !item.id.startsWith("aff-zen") && item.id !== "aff-1")
      .map((item) => item.id === "aff-4" ? { ...item, text: "My own edited line" } : item);
    old.affirmations.push({ id: "personal", text: "My personal words", category: "Mine" });
    old.affirmationPick = ["aff-4", "personal"];
    persist(old);
    const loaded = loadSaved(now);
    expect(loaded.affirmations.slice(0, 8).map((item) => item.id)).toEqual(["aff-6", "aff-4", ...EASTERN_AFFIRMATIONS.map((item) => item.id)]);
    expect(loaded.affirmations.find((item) => item.id === "aff-4")?.text).toBe("My own edited line");
    expect(loaded.affirmations.find((item) => item.id === "personal")).toEqual({ id: "personal", text: "My personal words", category: "Mine" });
    expect(loaded.affirmationPick).toEqual(["aff-4", "personal"]);
    expect(loaded.affirmations.some((item) => item.id === "aff-1")).toBe(false);
    loaded.affirmations = loaded.affirmations.filter((item) => item.id !== "aff-zen-1");
    persist(loaded);
    expect(loadSaved(now).affirmations.some((item) => item.id === "aff-zen-1")).toBe(false);
    expect(loadSaved(now).affirmations.filter((item) => item.id === "aff-dao-1")).toHaveLength(1);
  });

  it("keeps an old plan and history while adding V2 fields", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      v: 1,
      date: nightKey(now),
      plan: [{ id: "book", minutes: 30, parallel: false }],
      done: ["book"],
      skipped: [],
      history: [{ date: "2026-11-24", items: ["wash"], done: ["wash"], skipped: [], meditation: 30 }],
      meditationOn: true,
      meditation: 30,
    }));
    const loaded = loadSaved(now);
    expect(loaded.plan).toEqual([{ id: "book", minutes: 30, parallel: false }]);
    expect(loaded.done).toEqual(["book"]);
    expect(loaded.history).toHaveLength(1);
    expect(loaded.affirmations.length).toBeGreaterThanOrEqual(11);
    expect(loaded.flowers).toEqual([]);
  });

  it("round-trips temporary items, diaries and manually lit flowers", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    const saved = loadSaved(now);
    saved.plan = [{ id: "custom-water", name: "给植物浇水", minutes: 5, parallel: false, custom: true }];
    saved.diaries = [{ id: "d1", date: nightKey(now), text: "给植物浇水", summary: "想做 1 件", updatedAt: now.toISOString() }];
    saved.flowers = [{ id: "f1", text: "认真照顾植物", lit: true }];
    persist(saved);
    const loaded = loadSaved(now);
    expect(loaded.plan[0]).toMatchObject({ name: "给植物浇水", minutes: 5, custom: true });
    expect(loaded.diaries[0]?.text).toBe("给植物浇水");
    expect(loaded.flowers[0]?.lit).toBe(true);
  });
});
