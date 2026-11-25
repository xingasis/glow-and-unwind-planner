export type SoundKind = "nature" | "white" | "healing";
export const SOUNDS: { id: SoundKind; label: string }[] = [
  { id: "nature", label: "自然声" },
  { id: "white", label: "白噪声" },
  { id: "healing", label: "疗愈音景" },
];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let active: { stop: () => void } | null = null;
let level = 0.4;

function getCtx(): AudioContext {
  if (!ctx) {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) throw new Error("no audio");
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  return ctx;
}

function noise(c: AudioContext, brown: boolean): AudioBuffer {
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = w * 0.5;
  }
  return buf;
}

/** Synthesised, melody-free soundscapes. Returns true only if audio is actually running. */
export async function startSound(kind: SoundKind, volume: number): Promise<boolean> {
  let c: AudioContext;
  try {
    c = getCtx();
  } catch {
    return false;
  }
  stopSound();
  const out = c.createGain();
  out.connect(master as GainNode);
  const srcs: AudioScheduledSourceNode[] = [];
  const loop = (brown: boolean) => {
    const s = c.createBufferSource();
    s.buffer = noise(c, brown);
    s.loop = true;
    srcs.push(s);
    return s;
  };
  const lfo = (hz: number, depth: number, target: AudioParam) => {
    const o = c.createOscillator();
    o.frequency.value = hz;
    const g = c.createGain();
    g.gain.value = depth;
    o.connect(g).connect(target);
    srcs.push(o);
  };
  if (kind === "white") {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 4500;
    const g = c.createGain();
    g.gain.value = 0.3;
    loop(false).connect(lp).connect(g).connect(out);
  } else if (kind === "nature") {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    const g = c.createGain();
    g.gain.value = 0.6;
    loop(true).connect(lp).connect(g).connect(out);
    lfo(0.07, 0.35, g.gain);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2600;
    bp.Q.value = 0.7;
    const g2 = c.createGain();
    g2.gain.value = 0.02;
    loop(false).connect(bp).connect(g2).connect(out);
  } else {
    [110, 165, 220, 330].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.value = 0.05 / (i + 1);
      o.connect(g).connect(out);
      srcs.push(o);
      lfo(0.03 + i * 0.017, 0.03 / (i + 1), g.gain);
    });
  }
  srcs.forEach((s) => s.start());
  active = {
    stop: () => {
      srcs.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* already stopped */
        }
      });
      out.disconnect();
    },
  };
  setVolume(volume);
  try {
    await c.resume();
  } catch {
    /* blocked */
  }
  return (c.state as string) === "running";
}

export function setVolume(v: number): void {
  level = v;
  if (!ctx || !master || !active) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(level * 0.35, ctx.currentTime, 0.5);
}

export function stopSound(): void {
  if (!active || !ctx || !master) return;
  const a = active;
  active = null;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  setTimeout(() => a.stop(), 600);
}
