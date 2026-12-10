import type { ContextId } from "./data";
import { DEFAULT_AFFIRMATIONS, EASTERN_AFFIRMATIONS, type Affirmation, type DiaryEntry, type Flower } from "./journal";
import type { PlanItem } from "./schedule";
import { isSoundKind, type SoundKind } from "./sound";

export interface HistoryEntry {
  date: string;
  items: string[];
  done: string[];
  skipped: string[];
  meditation: number | null;
}
export interface Saved {
  v: 1;
  date: string;
  plan: PlanItem[];
  done: string[];
  skipped: string[];
  meditationOn: boolean;
  meditation: number;
  prevMeditation: number;
  mode: "calm" | "light";
  context: ContextId;
  sound: SoundKind;
  soundVariant: number;
  soundOn: boolean;
  volume: number;
  bedtime: string;
  firstStep: string;
  history: HistoryEntry[];
  environment: string[];
  diaries: DiaryEntry[];
  flowers: Flower[];
  affirmations: Affirmation[];
  affirmationPick: string[];
  affirmationEdition?: 1;
  lifeosUrl: string;
}

export const STORAGE_KEY = "lifeos-evening:v1";

/** The "night" runs until 04:00, so 1am still belongs to tonight. */
export function nightKey(d: Date): string {
  const x = new Date(d.getTime() - 4 * 3600000);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

export function defaults(now: Date): Saved {
  return {
    v: 1,
    date: nightKey(now),
    plan: [
      { id: "shower", minutes: 15, parallel: false },
      { id: "wash", minutes: 5, parallel: false },
      { id: "skincare", minutes: 5, parallel: false },
      { id: "book", minutes: 15, parallel: false },
    ],
    done: [],
    skipped: [],
    meditationOn: true,
    meditation: 30,
    prevMeditation: 30,
    mode: "calm",
    context: "unwashed",
    sound: "nature",
    soundVariant: 0,
    soundOn: true,
    volume: 0.4,
    bedtime: "23:30",
    firstStep: "",
    history: [],
    environment: [],
    diaries: [],
    flowers: [],
    affirmations: DEFAULT_AFFIRMATIONS.map((a) => ({ ...a })),
    affirmationPick: DEFAULT_AFFIRMATIONS.slice(0, 5).map((a) => a.id),
    affirmationEdition: 1,
    lifeosUrl: "",
  };
}

export function loadSaved(now: Date): Saved {
  const base = defaults(now);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Saved>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.plan)) return base;
    const s: Saved = { ...base, ...parsed, v: 1 };
    if (!isSoundKind(s.sound)) s.sound = "nature";
    if (typeof s.soundVariant !== "number") s.soundVariant = 0;
    for (const key of ["environment", "diaries", "flowers", "affirmations", "affirmationPick"] as const) {
      if (!Array.isArray(s[key])) Object.assign(s, { [key]: base[key] });
    }
    if (parsed.affirmationEdition !== 1) {
      const ids = new Set(s.affirmations.map((item) => item.id));
      const texts = new Set(s.affirmations.map((item) => item.text));
      const added = EASTERN_AFFIRMATIONS.filter((item) => !ids.has(item.id) && !texts.has(item.text));
      const order = new Map(DEFAULT_AFFIRMATIONS.map((item, index) => [item.id, index]));
      s.affirmations = [...s.affirmations, ...added.map((item) => ({ ...item }))]
        .sort((a, b) => (order.get(a.id) ?? DEFAULT_AFFIRMATIONS.length) - (order.get(b.id) ?? DEFAULT_AFFIRMATIONS.length));
      s.affirmationEdition = 1;
    }
    if (typeof s.lifeosUrl !== "string") s.lifeosUrl = "";
    if (s.date !== base.date) {
      const entry: HistoryEntry = {
        date: s.date,
        items: s.plan.map((p) => p.id),
        done: s.done,
        skipped: s.skipped,
        meditation: s.meditationOn ? s.meditation : null,
      };
      return { ...s, date: base.date, done: [], skipped: [], history: [entry, ...s.history].slice(0, 30) };
    }
    return s;
  } catch {
    return base;
  }
}

export function persist(s: Saved): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: stay in memory */
  }
}
