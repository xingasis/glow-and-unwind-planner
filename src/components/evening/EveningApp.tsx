import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";

import { ACTIVITIES, CONTEXTS, GROUPS, MEDITATION_OPTIONS, getActivity, planItemName } from "@/lib/evening/data";
import type { ParsedJournal } from "@/lib/evening/journal";
import { hhmm, usMarketOpen } from "@/lib/evening/market";
import { buildSchedule, type PlanItem } from "@/lib/evening/schedule";
import { STORAGE_KEY, defaults, loadSaved, persist, type Saved } from "@/lib/evening/storage";
import { cn } from "@/lib/utils";
import { Affirmations } from "./Affirmations";
import { FlowerGarden } from "./FlowerGarden";
import { PlanList } from "./PlanList";
import { suggestDrops } from "@/lib/evening/trim";
import { ReadingCards } from "./ReadingCards";
import { SoundBar } from "./SoundBar";
import { VoiceJournal } from "./VoiceJournal";
import { LangLayer } from "./LangLayer";
import { LANG_KEY, loadLang, type Lang } from "@/lib/evening/i18n";

export const BRAND = "一夕自在";

export function EveningApp() {
  const [s, setS] = useState<Saved>(() => defaults(new Date(0)));
  const [loaded, setLoaded] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => setLang(loadLang()), []);
  const switchLang = (next: string) => {
    if (next !== "en" && next !== "zh") return;
    setLang(next);
    try { localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
  };
  const [now, setNow] = useState<Date | null>(null);
  const [undo, setUndo] = useState<{ item: PlanItem; index: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const d = new Date();
    setS(loadSaved(d));
    setNow(d);
    setLoaded(true);
    const t = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (loaded) persist(s);
  }, [s, loaded]);
  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), 7000);
    return () => window.clearTimeout(t);
  }, [undo]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const up = (p: Partial<Saved>) => setS((prev) => ({ ...prev, ...p }));

  const market = useMemo(() => (now ? usMarketOpen(now) : null), [now]);
  const schedule = useMemo(
    () =>
      now
        ? buildSchedule(
            s.plan,
            now,
            s.meditationOn ? s.meditation : null,
            market && !market.weekend ? market.open : null,
            s.done,
          )
        : null,
    [now, s.plan, s.done, s.meditationOn, s.meditation, market],
  );

  const budget = useMemo(() => {
    if (!now || !schedule) return null;
    const [h, m] = s.bedtime.split(":").map(Number);
    const t = new Date(now);
    t.setHours(h ?? 23, m ?? 30, 0, 0);
    if ((h ?? 23) < 12 && now.getHours() >= 12) t.setDate(t.getDate() + 1);
    return Math.round((t.getTime() - schedule.end.getTime()) / 60000);
  }, [now, schedule, s.bedtime]);

  const planIds = s.plan.map((p) => p.id);

  const setMode = (m: "calm" | "light") => {
    if (m === s.mode) return;
    if (m === "light") up({ mode: m, prevMeditation: s.meditation, meditation: 5 });
    else up({ mode: m, meditation: s.prevMeditation || 30 });
  };
  const drops = budget !== null && budget < 0 ? suggestDrops(s.plan, -budget, s.done) : [];
  const toggleActivity = (id: string) => {
    if (planIds.includes(id)) up({ plan: s.plan.filter((p) => p.id !== id) });
    else addActivity(id);
  };
  const setMinutes = (id: string, minutes: number) => {
    const a = getActivity(id);
    if (!a) return;
    setS((prev) => ({
      ...prev,
      plan: prev.plan.some((p) => p.id === id)
        ? prev.plan.map((p) => (p.id === id ? { ...p, minutes } : p))
        : [...prev.plan, { id, minutes, parallel: false }],
      skipped: prev.skipped.filter((x) => x !== id),
    }));
  };
  const addActivity = (id: string) => {
    const a = getActivity(id);
    if (!a) return;
    setS((prev) => {
      if (prev.plan.some((p) => p.id === id)) return prev;
      return {
        ...prev,
        plan: [...prev.plan, { id, minutes: a.minutes, parallel: !!a.defaultParallel }],
        skipped: prev.skipped.filter((x) => x !== id),
      };
    });
  };
  const addFlowerCandidates = (texts: string[]) => {
    if (!texts.length) return;
    setS((prev) => {
      const existing = new Set(prev.flowers.map((f) => f.text));
      const fresh = texts.filter((text) => !existing.has(text)).map((text) => ({ id: crypto.randomUUID(), text, lit: false }));
      return fresh.length ? { ...prev, flowers: [...prev.flowers, ...fresh] } : prev;
    });
  };
  const applyVoice = (parsed: ParsedJournal) => {
    setS((prev) => {
      let plan = [...prev.plan];
      let done = [...prev.done];
      let meditation = prev.meditation;
      let meditationOn = prev.meditationOn;
      for (const activity of parsed.activities) {
        if (activity.status !== "want") {
          if (activity.status === "done" && activity.id && plan.some((p) => p.id === activity.id) && !done.includes(activity.id)) done.push(activity.id);
          continue;
        }
        if (activity.id === "meditation") {
          meditation = activity.minutes;
          meditationOn = true;
          continue;
        }
        if (activity.custom) {
          if (plan.some((p) => p.custom && p.name === activity.name)) continue;
          plan.push({ id: `custom-${crypto.randomUUID()}`, name: activity.name, minutes: activity.minutes, parallel: false, custom: true });
          continue;
        }
        if (!activity.id) continue;
        const existing = plan.find((p) => p.id === activity.id);
        if (existing) {
          if (activity.explicitMinutes) plan = plan.map((p) => p.id === activity.id ? { ...p, minutes: activity.minutes } : p);
          continue;
        }
        const permanent = getActivity(activity.id);
        plan.push({ id: activity.id, minutes: activity.minutes, parallel: !!permanent?.defaultParallel });
      }
      return { ...prev, plan, done, meditation, meditationOn, skipped: prev.skipped.filter((id) => !plan.some((p) => p.id === id)) };
    });
  };
  const toggleEnvironment = (id: string) => up({ environment: s.environment.includes(id) ? s.environment.filter((x) => x !== id) : [...s.environment, id] });
  const skip = (id: string) => {
    const index = s.plan.findIndex((p) => p.id === id);
    const item = s.plan[index];
    if (!item) return;
    setUndo({ item, index });
    setS((prev) => ({
      ...prev,
      plan: prev.plan.filter((p) => p.id !== id),
      skipped: [...prev.skipped.filter((x) => x !== id), id],
      done: prev.done.filter((x) => x !== id),
    }));
  };
  const skipFromLibrary = (id: string) => {
    if (s.plan.some((p) => p.id === id)) return skip(id);
    setS((prev) => ({ ...prev, skipped: [...prev.skipped.filter((x) => x !== id), id] }));
  };
  const doUndo = () => {
    if (!undo) return;
    setS((prev) => {
      const plan = [...prev.plan];
      plan.splice(Math.min(undo.index, plan.length), 0, undo.item);
      return { ...prev, plan, skipped: prev.skipped.filter((x) => x !== undo.item.id) };
    });
    setUndo(null);
  };

  const exportData = () => JSON.stringify({ app: "LifeOS Evening", exportedAt: new Date().toISOString(), ...s }, null, 2);
  const download = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = `lifeos-evening-${s.date}.json`;
    el.click();
    URL.revokeObjectURL(url);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportData());
      setToast("记录已复制");
    } catch {
      setToast("复制失败，可改用导出");
    }
  };
  const reset = () => {
    if (!window.confirm("清除本机所有计划与历史？此操作无法撤销。")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setS(defaults(new Date()));
    setToast("已重置");
  };

  const bothFace = planIds.includes("beauty") && planIds.includes("guasha");
  const doneCount = s.plan.filter((p) => s.done.includes(p.id)).length;
  const last = s.history[0];

  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      <LangLayer lang={lang} />
      <div aria-hidden className="pointer-events-none fixed -right-24 -top-24 h-72 w-72 rounded-full bg-gold-soft opacity-70 blur-3xl" />
      <div aria-hidden className="pointer-events-none fixed -left-32 top-1/3 h-80 w-80 rounded-full bg-tea-soft opacity-70 blur-3xl" />

      <main className="relative mx-auto flex max-w-md flex-col gap-5 px-5 pt-safe pb-32">
        {/* Header */}
        <header id="tonight" className="flex items-end justify-between pt-2">
          <div>
            <p className="text-xs tracking-[0.3em] text-muted-foreground">
              {now ? now.toLocaleDateString(lang === "en" ? "en-US" : "zh-CN", { month: "long", day: "numeric", weekday: "long" }) : "\u00a0"}
            </p>
            <h1 className="mt-1 font-display text-[2rem] leading-tight tracking-wide">{BRAND}</h1>
          </div>
          <div className="flex flex-col items-end gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" data-no-i18n className="h-10 rounded-full border-border bg-card/80 px-3 text-xs text-foreground">
                  <Languages aria-hidden="true" />
                  languages
                  <ChevronDown aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" data-no-i18n>
                <DropdownMenuRadioGroup value={lang} onValueChange={switchLang} aria-label="languages">
                  <DropdownMenuRadioItem value="zh" className="min-h-11">中文</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="en" className="min-h-11">English</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <p className="font-display text-3xl tabular-nums text-gold-foreground" aria-label="当前时间">
              {now ? hhmm(now) : "--:--"}
            </p>
          </div>
        </header>

        <SoundBar
          ready={loaded}
          kind={s.sound}
          on={s.soundOn}
          volume={s.volume}
          variant={s.soundVariant}
          onKind={(k, v) => up({ sound: k, soundVariant: v })}
          onOn={(v) => up({ soundOn: v })}
          onVolume={(v) => up({ volume: v })}
        />

        {/* Context */}
        <section aria-label="此刻情境">
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label="此刻在哪">
            {CONTEXTS.map((c) => (
              <button
                key={c.id}
                role="radio"
                aria-checked={s.context === c.id}
                onClick={() => up({ context: c.id })}
                className={cn(
                  "h-11 shrink-0 rounded-full border px-5 text-sm transition-colors",
                  s.context === c.id
                    ? "border-transparent bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </section>

        {/* North star */}
        <section aria-labelledby="star-title" className="surface relative overflow-hidden p-5">
          <div aria-hidden className="bg-moon animate-breathe absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-80 blur-sm" />
          <div className="relative flex items-start gap-3">
            <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden className="mt-0.5 shrink-0 text-gold">
              <path fill="currentColor" d="M12 1.5c.5 5.2 2.3 7.9 10.5 10.5C14.3 14.6 12.5 17.3 12 22.5 11.5 17.3 9.7 14.6 1.5 12 9.7 9.4 11.5 6.7 12 1.5Z" />
            </svg>
            <div className="flex-1">
              <h2 id="star-title" className="font-display text-lg leading-snug">冥想<span className="block text-sm text-gold-foreground">今晚的北极星</span></h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {s.meditationOn
                  ? `想做就做。预计 ${schedule?.meditationFinish ? hhmm(schedule.meditationFinish) : "--:--"} 完成`
                  : "今晚先不冥想，也没关系。"}
              </p>
            </div>
            <button
              onClick={() => up({ meditationOn: !s.meditationOn })}
              aria-pressed={s.meditationOn}
              className={cn(
                "h-10 shrink-0 rounded-full px-4 text-sm transition-colors",
                s.meditationOn ? "bg-gold text-gold-foreground shadow-glow" : "bg-muted text-muted-foreground",
              )}
            >
              {s.meditationOn ? "今晚想冥想" : "点亮"}
            </button>
          </div>
          <div
            className={cn("relative mt-4 grid grid-cols-6 gap-1.5", !s.meditationOn && "opacity-40")}
            role="radiogroup"
            aria-label="冥想时长"
          >
            {MEDITATION_OPTIONS.map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={s.meditation === m}
                onClick={() => up({ meditation: m, meditationOn: true })}
                className={cn(
                  "h-11 rounded-full text-sm tabular-nums transition-colors",
                  s.meditation === m ? "bg-foreground text-background" : "bg-card/70 text-muted-foreground",
                )}
              >
                {m}′
              </button>
            ))}
          </div>
          <div className="relative mt-4 grid grid-cols-2 gap-2 rounded-full bg-muted p-1" role="radiogroup" aria-label="今晚节奏">
            {(
              [
                ["calm", "今晚从容"],
                ["light", "轻量一点"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="radio"
                aria-checked={s.mode === id}
                onClick={() => setMode(id)}
                className={cn(
                  "h-11 rounded-full text-sm transition-all duration-200",
                  s.mode === id
                    ? id === "calm"
                      ? "bg-primary text-primary-foreground shadow-soft"
                      : "bg-gold text-gold-foreground shadow-soft"
                    : "text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </section>


        {/* Voice diary */}
        <section id="diary" aria-labelledby="diary-title" className="flex scroll-mt-6 flex-col gap-3 pt-2">
          <div className="px-1">
            <h2 id="diary-title" className="font-display text-xl">语音日记</h2>
            <p className="text-xs text-muted-foreground">一次说完，提取日记、小红花候选和今晚活动</p>
          </div>
          <VoiceJournal diaries={s.diaries} onDiaries={(diaries) => up({ diaries })} onApply={applyVoice} onCandidates={addFlowerCandidates} />
        </section>

        <label className="surface flex flex-col gap-2 px-4 py-3">
            <span className="text-sm font-medium">工作停机 · 明天第一步</span>
            <span className="text-xs text-muted-foreground">合上电脑前，替 AI 工作留一句话，明早直接接着走。</span>
            <input
              value={s.firstStep}
              onChange={(e) => up({ firstStep: e.target.value })}
              placeholder="例如：打开草稿，改完第三段"
              className="h-11 rounded-xl border border-input bg-background px-3 text-sm placeholder:text-muted-foreground/70"
            />
        </label>

        {/* Library */}
        <section id="library" aria-labelledby="lib-title" className="flex scroll-mt-6 flex-col gap-4 pt-4">
          <h2 id="lib-title" className="px-1 font-display text-xl">活动库</h2>
          {s.context === "washed" && (
            <div className="rounded-2xl bg-tea-soft/60 px-3 py-2">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="shrink-0 text-xs font-medium">营造温馨氛围</span>
                <BoostButton label="小灯" on={s.environment.includes("lamp")} onClick={() => toggleEnvironment("lamp")} />
                <BoostButton label="香薰" on={s.environment.includes("aroma")} onClick={() => toggleEnvironment("aroma")} />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">环境微动作，不单独计时；明火离开或睡前熄灭。</p>
            </div>
          )}
          {GROUPS.map((g) => {
            const acts = ACTIVITIES.filter((a) => a.group === g.id);
            return (
              <div key={g.id} className="surface p-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <h3 className="font-display text-base">{g.name}</h3>
                  <span className="text-xs text-muted-foreground">{g.sub}</span>
                </div>
                <div className={cn("grid gap-2", acts.length === 4 || acts.length === 1 ? "grid-cols-2" : "grid-cols-3")}>
                  {acts.map((a) => {
                    const on = planIds.includes(a.id);
                    const cur = s.plan.find((p) => p.id === a.id)?.minutes;
                    return (
                      <div key={a.id} className="flex flex-col gap-1.5">
                      <button
                        onClick={() => toggleActivity(a.id)}
                        aria-pressed={on}
                        className={cn(
                          "flex min-h-16 flex-col items-center justify-center rounded-2xl px-2 py-2 text-sm transition-all active:scale-95",
                          on ? "bg-primary text-primary-foreground shadow-soft" : "bg-muted text-foreground",
                        )}
                      >
                        <span>{a.name}</span>
                        <span className={cn("text-[11px]", on ? "opacity-80" : "text-muted-foreground")}>
                          {a.options ? `${s.plan.find((p) => p.id === a.id)?.minutes ?? a.minutes}` : a.minutes} 分
                          {on && schedule?.slots[a.id]
                            ? ` · ${hhmm(schedule.slots[a.id]!.finish)} 完成`
                            : a.parallelOk && " · 可并行"}
                        </span>
                      </button>
                      {a.options && (
                        <div className="flex gap-1" role="group" aria-label={`${a.name}时长`}>
                          {a.options.map((m) => (
                            <button
                              key={m}
                              onClick={() => setMinutes(a.id, m)}
                              aria-pressed={on && cur === m}
                              className={cn(
                                "h-8 flex-1 rounded-full text-[11px] tabular-nums transition-colors",
                                on && cur === m ? "bg-gold-soft text-gold-foreground" : "bg-background/60 text-muted-foreground",
                              )}
                            >
                              {m}′
                            </button>
                          ))}
                        </div>
                      )}
                      {a.id === "ibkr" && (
                        <button
                          onClick={() => skipFromLibrary(a.id)}
                          aria-pressed={s.skipped.includes(a.id)}
                          className={cn(
                            "h-9 rounded-full text-xs transition-colors",
                            s.skipped.includes(a.id) ? "bg-gold text-gold-foreground" : "bg-gold-soft text-gold-foreground",
                          )}
                        >
                          {s.skipped.includes(a.id) ? "今晚已留白" : "今晚不做"}
                        </button>
                      )}
                      </div>
                    );
                  })}
                </div>
                {g.id === "hand" && (
                  <div className="mt-3 rounded-2xl bg-gold-soft/55 px-3 py-2">
                    <div className="flex items-center gap-2 overflow-x-auto">
                      <span className="shrink-0 text-xs font-medium">暖暖身体，宠爱自己</span>
                      <BoostButton label="艾灸仪" on={planIds.includes("moxa")} onClick={() => addActivity("moxa")} />
                      <BoostButton label="按摩仪" on={planIds.includes("massager")} onClick={() => addActivity("massager")} />
                      <BoostButton label="刮痧按摩" on={planIds.includes("guasha")} onClick={() => addActivity("guasha")} />
                    </div>
                  </div>
                )}
                {g.id === "quiet" && (planIds.includes("book") || planIds.includes("journal")) && (
                  <div className="mt-3 flex items-center gap-2 overflow-x-auto rounded-2xl bg-tea-soft/50 px-3 py-2">
                    <span className="shrink-0 text-xs">阅读写日记时，也可以有声音</span>
                    <BoostButton label="音乐" on={planIds.includes("music")} onClick={() => addActivity("music")} />
                  </div>
                )}
                {g.id === "late" && market && (
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    美股今晚 {hhmm(market.open)} 开盘（{market.dst ? "夏令时" : "冬令时"}）
                    {market.weekend ? " · 今日周末休市" : ""} · 节假日未验证
                    {planIds.includes("ibkr") ? " · 可与阅读、写日记、护肤或清醒冥想并行" : ""}
                  </p>
                )}
                {g.id === "device" && bothFace && (
                  <p className="mt-3 rounded-xl bg-gold-soft px-3 py-2 text-xs text-gold-foreground">
                    美容仪和刮痧，建议分开两晚，皮肤会更舒服。
                  </p>
                )}
              </div>
            );
          })}
        </section>

        {/* Current combination */}
        <section aria-labelledby="combo-title" className="flex flex-col gap-3">
          <div className="flex items-end justify-between px-1">
            <div>
              <h2 id="combo-title" className="font-display text-xl">今晚的组合</h2>
              <p className="text-xs text-muted-foreground">
                完成 {doneCount}/{s.plan.length} · 拖动左侧手柄或用箭头调整顺序
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl tabular-nums">{schedule ? hhmm(schedule.end) : "--:--"}</p>
              <p className="text-[11px] text-muted-foreground">预计可以入睡</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
            <span>想在</span>
            {["23:00", "23:30", "00:00"].map((b) => (
              <button
                key={b}
                onClick={() => up({ bedtime: b })}
                aria-pressed={s.bedtime === b}
                className={cn(
                  "h-9 rounded-full px-3 tabular-nums",
                  s.bedtime === b ? "bg-tea-soft text-foreground" : "bg-transparent",
                )}
              >
                {b}
              </button>
            ))}
            <span>
              前入睡
              {budget !== null && (budget >= 0 ? ` · 余 ${budget} 分` : ` · 超出 ${-budget} 分`)}
            </span>
          </div>

          {budget !== null && budget < 0 && drops.length > 0 && (
            <div className="surface flex flex-col gap-2 px-4 py-3">
              <p className="text-sm">
                超出 {-budget} 分钟 · <span className="text-muted-foreground">放下这些，就能按时入睡</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {drops.map((id) => {
                  const it = s.plan.find((p) => p.id === id);
                  return (
                    <button
                      key={id}
                      onClick={() => skip(id)}
                      className="h-10 rounded-full bg-gold-soft px-4 text-sm text-gold-foreground"
                    >
                      今晚不做 · {it ? planItemName(it) : id} {it?.minutes}′
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-muted-foreground">冥想会一直留着。</p>
            </div>
          )}

          <p className="px-1 text-[11px] leading-5 text-muted-foreground">
            「并行」与当前这一组同时开始，不绑定某一项，按实际重叠计时。艾灸和按摩需保持清醒看护，设备允许才并行，不与睡眠并行。
            {s.plan.some((p) => p.custom) ? " 临时事项只在今晚，可改名、时长、顺序和并行，不进入永久库。" : ""}
          </p>
          <PlanList
            items={s.plan}
            schedule={schedule}
            done={s.done}
            onChange={(plan) => up({ plan })}
            onToggleDone={(id) =>
              up({ done: s.done.includes(id) ? s.done.filter((x) => x !== id) : [...s.done, id] })
            }
            onSkip={skip}
          />

          {s.skipped.length > 0 && (
            <div className="rounded-2xl bg-gold-soft/60 px-4 py-3">
              <p className="text-sm text-gold-foreground">今晚留白了 {s.skipped.length} 件，多出来的时间属于你。</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {s.skipped.map((id) => {
                  const activity = getActivity(id);
                  return activity ? (
                    <button
                      key={id}
                      onClick={() => addActivity(id)}
                      className="h-9 rounded-full bg-card px-3 text-xs text-muted-foreground"
                      aria-label={`把 ${activity.name} 加回今晚`}
                    >
                      {activity.name} · 加回
                    </button>
                  ) : (
                    <span key={id} className="rounded-full bg-card px-3 py-2 text-xs text-muted-foreground">临时事项已留白</span>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Flowers */}
        <section aria-labelledby="flowers-title" className="flex flex-col gap-3 pt-4">
          <div className="px-1">
            <h2 id="flowers-title" className="font-display text-xl">今天的小红花</h2>
            <p className="text-xs text-muted-foreground">候选不会自动绽放，值得肯定什么由你决定</p>
          </div>
          <FlowerGarden flowers={s.flowers} onChange={(flowers) => up({ flowers })} />
        </section>

        {/* Affirmations */}
        <section aria-labelledby="affirm-title" className="flex flex-col gap-3 pt-4">
          <div className="px-1">
            <h2 id="affirm-title" className="font-display text-xl">积极暗示</h2>
            <p className="text-xs text-muted-foreground">选几句，慢慢读给自己听</p>
          </div>
          <Affirmations
            lang={lang}
            items={s.affirmations}
            selected={s.affirmationPick}
            planned={planIds.includes("affirm")}
            onChange={(affirmations) => up({ affirmations })}
            onSelected={(affirmationPick) => up({ affirmationPick })}
            onAddActivity={() => toggleActivity("affirm")}
          />
        </section>

        {/* Reading */}
        <section id="reading" aria-labelledby="read-title" className="flex scroll-mt-6 flex-col gap-3 pt-4">
          <h2 id="read-title" className="px-1 font-display text-xl">阅读灵感</h2>
          <ReadingCards />
        </section>

        {/* Records */}
        <section id="records" aria-labelledby="rec-title" className="flex scroll-mt-6 flex-col gap-3 pt-4">
          <h2 id="rec-title" className="px-1 font-display text-xl">记录</h2>
          <div className="surface p-4">
            <p className="text-sm font-medium">昨晚</p>
            {last ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {last.date} · 完成 {last.done.length}/{last.items.length}
                {last.meditation ? ` · 冥想 ${last.meditation} 分` : ""}
                {last.skipped.length ? ` · 留白 ${last.skipped.length}` : ""}
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">还没有历史，明天这里会出现今晚的记录。</p>
            )}
            {s.history.length > 1 && (
              <ul className="mt-3 flex flex-col gap-1 text-xs text-muted-foreground">
                {s.history.slice(1, 7).map((h) => (
                  <li key={h.date}>
                    {h.date} · {h.done.length}/{h.items.length}
                    {h.meditation ? ` · 冥想 ${h.meditation}′` : ""}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button onClick={download} className="h-11 rounded-full bg-muted text-sm">导出 JSON</button>
              <button onClick={() => void copy()} className="h-11 rounded-full bg-muted text-sm">复制记录</button>
              <button onClick={reset} className="h-11 rounded-full bg-muted text-sm text-destructive">重置</button>
            </div>
          </div>
          <div className="px-1 text-xs leading-6 text-muted-foreground">
            <p>本地隐私模式：计划、日记和花朵只保存在这台设备的浏览器里。浏览器语音转写的例外见语音日记说明。无需登录，暂不支持跨设备同步。</p>
            <label className="mt-3 flex flex-col gap-1.5">
              你的 LifeOS 对话链接（可选，仅存本机）
              <input
                type="url"
                value={s.lifeosUrl}
                onChange={(e) => up({ lifeosUrl: e.target.value })}
                placeholder="粘贴 https:// 链接"
                className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
              />
            </label>
            {/^https:\/\//.test(s.lifeosUrl) && (
              <a href={s.lifeosUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block underline underline-offset-4">
                打开我保存的 LifeOS 对话 ↗
              </a>
            )}
          </div>
        </section>
      </main>

      {/* Undo / toast */}
      {(undo || toast) && (
        <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-5" aria-live="polite">
          <div className="surface flex items-center gap-3 px-5 py-2.5 shadow-glow">
            <span className="text-sm">{undo ? `已留白：${planItemName(undo.item)}` : toast}</span>
            {undo && (
              <button onClick={doUndo} className="h-9 rounded-full bg-foreground px-4 text-sm text-background">
                撤销
              </button>
            )}
          </div>
        </div>
      )}

      <nav aria-label="主导航" className="fixed inset-x-0 bottom-0 z-20 border-t border-border/60 bg-card/85 pb-safe backdrop-blur-lg">
        <div className="mx-auto grid max-w-md grid-cols-4 pt-2">
          {[
            ["#tonight", "今晚"],
            ["#library", "活动"],
            ["#reading", "阅读"],
            ["#records", "记录"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="flex h-11 items-center justify-center text-sm text-muted-foreground active:text-foreground">
              {label}
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}

function BoostButton({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "h-9 shrink-0 rounded-full px-3 text-xs transition-colors",
        on ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
      )}
    >
      {on ? "✓ " : "＋"}{label}
    </button>
  );
}
