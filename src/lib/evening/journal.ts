import { ACTIVITIES, getActivity } from "./data";

export type EntryStatus = "done" | "want" | "skip" | "unsure";

export interface DiaryEntry {
  id: string;
  date: string;
  text: string;
  summary: string;
  updatedAt: string;
}
export interface Flower {
  id: string;
  text: string;
  lit: boolean;
}
export interface Affirmation {
  id: string;
  text: string;
  category: string;
}

export function affirmationBatch(items: Affirmation[], batch: number): Affirmation[] {
  if (items.length <= 6) return items;
  const start = (batch % Math.ceil(items.length / 6)) * 6;
  return Array.from({ length: 6 }, (_, index) => items[(start + index) % items.length]).filter((item): item is Affirmation => item !== undefined);
}
export interface ExtractedActivity {
  key: string;
  id: string | null;
  name: string;
  minutes: number;
  explicitMinutes: boolean;
  status: EntryStatus;
  custom: boolean;
}
export interface ParsedJournal {
  entries: { text: string; status: EntryStatus }[];
  activities: ExtractedActivity[];
  flowerCandidates: string[];
  summary: string;
}

/** Original reflections inspired by these traditions, not quotations from scripture. */
export const EASTERN_AFFIRMATIONS: Affirmation[] = [
  { id: "aff-dao-1", text: "我顺应自己的节奏，不强求每一步", category: "道家 · 原创转述" },
  { id: "aff-dao-2", text: "柔软不是软弱，我可以像水一样前行", category: "道家 · 原创转述" },
  { id: "aff-buddhist-1", text: "念头来了又去，我不必跟随每一个念头", category: "佛家 · 原创转述" },
  { id: "aff-buddhist-2", text: "我以慈悲待自己，也把善意留给他人", category: "佛家 · 原创转述" },
  { id: "aff-zen-1", text: "此刻只做此刻的事，心可以慢慢安住", category: "禅宗 · 原创转述" },
  { id: "aff-zen-2", text: "不急着得到答案，先回到这一口呼吸", category: "禅宗 · 原创转述" },
];

export const DEFAULT_AFFIRMATIONS: Affirmation[] = [
  { id: "aff-6", text: "Relax but alert", category: "安住当下" },
  { id: "aff-4", text: "我跟自己站在一起", category: "与自己结盟" },
  ...EASTERN_AFFIRMATIONS,
  { id: "aff-1", text: "我是好的", category: "本自具足" },
  { id: "aff-2", text: "我值得拥有世界上的一切", category: "本自具足" },
  { id: "aff-3", text: "我本自具足", category: "本自具足" },
  { id: "aff-5", text: "全世界我最大", category: "生命的主权" },
  { id: "aff-7", text: "我的存在本身就有价值", category: "本自具足" },
  { id: "aff-8", text: "无论发生什么，我都不离开自己", category: "与自己结盟" },
  { id: "aff-9", text: "我是自己生命的中心", category: "生命的主权" },
  { id: "aff-10", text: "松而不懈，静而不滞", category: "安住当下" },
  { id: "aff-11", text: "我不需要先证明自己，才配得到照顾", category: "温柔的力量" },
];

const ALIASES: Record<string, string[]> = {
  book: ["纸书", "阅读", "看书", "读书", "reading", "read a book", "read"],
  ibkr: ["IBKR", "ibkr", "美股", "看盘", "开盘", "stock market", "market open", "stocks"],
  chant: ["唱诵八大咒", "八大咒", "唱诵", "mantra", "chanting", "chant"],
  affirm: ["积极暗示", "肯定语", "自我暗示", "affirmations", "affirmation"],
  guasha: ["刮痧按摩", "面部刮痧", "刮痧", "gua sha", "guasha"],
  skincare: ["基础护肤", "护肤", "skincare", "skin care"],
  massager: ["按摩仪", "massager"],
  moxa: ["艾灸仪", "艾灸", "moxibustion", "moxa"],
  calligraphy: ["练字", "calligraphy", "handwriting"],
  shower: ["洗澡", "shower", "bath"],
  wash: ["洗漱", "wash up", "brush teeth", "brush my teeth"],
  beauty: ["美容仪", "beauty device"],
  oil: ["精油按摩", "精油", "oil massage", "essential oil"],
  journal: ["写日记", "日记", "journaling", "journal"],
  music: ["音乐", "music"],
};
const ALIAS_ROWS = Object.entries(ALIASES).flatMap(([id, aliases]) => aliases.map((alias) => ({ id, alias }))).sort((a, b) => b.alias.length - a.alias.length);

function explicitStatus(text: string): EntryStatus | null {
  if (/不确定|可能|也许|待定|再说|纠结|\b(?:maybe|not sure|unsure|might|perhaps)\b/i.test(text)) return "unsure";
  if (/不想做|不再做|今晚不做|不做|跳过|取消|算了|\b(?:don't want|do not want|skip|not tonight|won't|cancel)\b/i.test(text)) return "skip";
  if (/今晚|想做|要做|准备|待会|打算|计划|\b(?:tonight|want to|going to|gonna|plan to|will|i'll)\b/i.test(text)) return "want";
  if (/已完成|已经完成|完成了|做了|冥想了|洗了|看了|写了|练了|唱了|浇了|按摩了|\b(?:did|done|finished|already|meditated|showered|read|wrote)\b/i.test(text)) return "done";
  return null;
}

function minutesIn(text: string, fallback: number): number {
  const match = text.match(/(\d{1,3})\s*(?:分钟|分|min(?:ute)?s?)/i);
  if (match) return Math.min(240, Math.max(1, Number(match[1])));
  if (/半小时|half an hour/i.test(text)) return 30;
  return fallback;
}

function customName(text: string): string {
  return text
    .replace(/今晚|想做|要做|准备|待会儿?|打算|计划/g, "")
    .replace(/\b(?:tonight|i|want to|going to|gonna|plan to|will|i'll|for|and|then|to)\b/gi, " ")
    .replace(/\d{1,3}\s*(?:分钟|分|min(?:ute)?s?)/gi, "")
    .replace(/半小时|half an hour/gi, "")
    .replace(/^(?:我|先|再|要|去)/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

function flowerFor(text: string, activityName?: string): string | null {
  if (/拒绝|边界|真实需求|表达.*需求|说出.*需要|boundar|said no|my needs?/i.test(text)) return "表达真实的需求，也温柔地守住边界";
  if (/允许.*休息|累了.*休息|休息|\brest(?:ed)?\b/i.test(text)) return "累的时候，允许自己休息";
  if (/身体|护肤|洗澡|按摩|艾灸|运动|my body|skincare|shower|massage|exercise|workout/i.test(text)) return "认真照顾自己的身体";
  if (activityName) return `完成了${activityName}，认真照顾了今天的自己`;
  return null;
}

/** Local, deterministic extraction: no AI request, no upload, no per-call fee. */
export function parseJournal(text: string): ParsedJournal {
  const entries: { text: string; status: EntryStatus }[] = [];
  const activities = new Map<string, ExtractedActivity>();
  const flowers = new Set<string>();

  const sentences = text.split(/[\n。！？!?；;]+/).map((x) => x.trim()).filter(Boolean);
  for (const sentence of sentences) {
    let inherited: EntryStatus | null = null;
    const clauses = sentence.split(/[，,、]+|\s+(?:and|then)\s+/i).map((x) => x.trim()).filter(Boolean);
    for (const clause of clauses) {
      const explicit = explicitStatus(clause);
      const status = explicit ?? inherited ?? "unsure";
      if (explicit) inherited = explicit;
      entries.push({ text: clause, status });

      let matched = false;
      for (const { id, alias } of ALIAS_ROWS) {
        if (!clause.toLowerCase().includes(alias.toLowerCase())) continue;
        const activity = getActivity(id);
        if (!activity) continue;
        matched = true;
        const extracted: ExtractedActivity = {
          key: id,
          id,
          name: activity.name,
          minutes: minutesIn(clause, activity.minutes),
          explicitMinutes: /\d{1,3}\s*(?:分钟|分|min)|半小时|half an hour/i.test(clause),
          status,
          custom: false,
        };
        activities.set(id, extracted);
        const flower = status === "done" ? flowerFor(clause, activity.name) : flowerFor(clause);
        if (flower) flowers.add(flower);
      }

      if (/冥想|meditat/i.test(clause)) {
        matched = true;
        activities.set("meditation", { key: "meditation", id: "meditation", name: "冥想", minutes: minutesIn(clause, 30), explicitMinutes: /\d{1,3}\s*(?:分钟|分|min)|半小时|half an hour/i.test(clause), status, custom: false });
        const flower = status === "done" ? flowerFor(clause, "冥想") : flowerFor(clause);
        if (flower) flowers.add(flower);
      }

      if (!matched && status === "want") {
        const name = customName(clause);
        if (name.length >= 2 && !/^(?:和|跟|与|然后)$/.test(name)) {
          const key = `custom:${name}`;
          activities.set(key, { key, id: null, name, minutes: minutesIn(clause, 5), explicitMinutes: /\d{1,3}\s*(?:分钟|分|min)|半小时|half an hour/i.test(clause), status, custom: true });
        }
      }
      const flower = flowerFor(clause);
      if (flower) flowers.add(flower);
    }
  }

  const counts = entries.reduce<Record<EntryStatus, number>>((acc, entry) => {
    acc[entry.status] += 1;
    return acc;
  }, { done: 0, want: 0, skip: 0, unsure: 0 });
  const parts = [
    counts.done ? `完成 ${counts.done} 件` : "",
    counts.want ? `想做 ${counts.want} 件` : "",
    counts.skip ? `放下 ${counts.skip} 件` : "",
    counts.unsure ? `不确定 ${counts.unsure} 件` : "",
  ].filter(Boolean);

  return {
    entries,
    activities: [...activities.values()],
    flowerCandidates: [...flowers],
    summary: parts.length ? `今天：${parts.join("，")}。这些都是当晚真实的状态，不需要强迫自己。` : "今晚只记下这一刻，也很好。",
  };
}

export function defaultActivityMinutes(id: string): number {
  return ACTIVITIES.find((a) => a.id === id)?.minutes ?? 5;
}
