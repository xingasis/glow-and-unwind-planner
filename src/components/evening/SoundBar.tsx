import { useEffect, useRef, useState } from "react";

import { SOUNDS, setVolume, startSound, stopSound, type SoundKind } from "@/lib/evening/sound";
import { cn } from "@/lib/utils";

interface Props {
  ready: boolean;
  kind: SoundKind;
  on: boolean;
  volume: number;
  onKind: (k: SoundKind) => void;
  onOn: (v: boolean) => void;
  onVolume: (v: number) => void;
}

export function SoundBar({ ready, kind, on, volume, onKind, onOn, onVolume }: Props) {
  const [status, setStatus] = useState<"off" | "playing" | "blocked">("off");
  const volRef = useRef(volume);
  volRef.current = volume;

  useEffect(() => {
    if (!ready) return;
    if (!on) {
      stopSound();
      setStatus("off");
      return;
    }
    let cancelled = false;
    const unlock = () => {
      void startSound(kind, volRef.current).then((ok) => !cancelled && setStatus(ok ? "playing" : "blocked"));
    };
    void startSound(kind, volRef.current).then((ok) => {
      if (cancelled) return;
      setStatus(ok ? "playing" : "blocked");
      if (!ok) window.addEventListener("pointerdown", unlock, { once: true });
    });
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", unlock);
    };
  }, [ready, on, kind]);

  useEffect(() => setVolume(volume), [volume]);
  useEffect(() => () => stopSound(), []);

  const label =
    status === "playing" ? "正在播放" : status === "blocked" ? "轻触任意处开启声音" : on ? "准备中" : "已静音";

  return (
    <section aria-label="声景" className="surface flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={cn("h-2.5 w-2.5 rounded-full", status === "playing" ? "animate-breathe bg-tea" : "bg-border")}
        />
        <p className="flex-1 text-sm text-muted-foreground" aria-live="polite">
          声景 · {label}
        </p>
        <button
          onClick={() => onOn(!on)}
          aria-pressed={on}
          className="h-10 rounded-full bg-muted px-4 text-sm text-foreground"
        >
          {on ? "停止" : "播放"}
        </button>
      </div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="选择声景">
        {SOUNDS.map((s) => (
          <button
            key={s.id}
            role="radio"
            aria-checked={kind === s.id}
            onClick={() => {
              onKind(s.id);
              if (!on) onOn(true);
            }}
            className={cn(
              "h-11 rounded-full text-[13px] transition-colors",
              kind === s.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-3 text-xs text-muted-foreground">
        音量
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          aria-label="声景音量"
          className="h-8 flex-1 accent-primary"
        />
      </label>
    </section>
  );
}
