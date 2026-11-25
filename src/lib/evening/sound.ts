export type SoundKind = "nature" | "stream" | "rain" | "white" | "healing";
export const SOUNDS: { id: SoundKind; label: string }[] = [
  { id: "nature", label: "海浪" },
  { id: "stream", label: "溪流" },
  { id: "rain", label: "细雨" },
  { id: "healing", label: "颂钵" },
  { id: "white", label: "白噪声" },
];
export const isSoundKind = (v: unknown): v is SoundKind => SOUNDS.some((s) => s.id === v);

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let active: { stop: () => void } | null = null;
let level = 0.4;
const bufCache = new Map<string, AudioBuffer>();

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

type Color = "white" | "pink" | "brown";
function noise(c: AudioContext, color: Color): AudioBuffer {
  const hit = bufCache.get(color);
  if (hit) return hit;
  const len = c.sampleRate * 6;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (color === "brown") {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else if (color === "pink") {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    } else d[i] = w * 0.5;
  }
  bufCache.set(color, buf);
  return buf;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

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
  const timers: number[] = [];
  const loop = (color: Color) => {
    const s = c.createBufferSource();
    s.buffer = noise(c, color);
    s.loop = true;
    s.loopStart = 0;
    srcs.push(s);
    return s;
  };
  const filt = (type: BiquadFilterType, f: number, q = 0.7) => {
    const b = c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const gain = (v: number) => {
    const g = c.createGain();
    g.gain.value = v;
    return g;
  };
  const lfo = (hz: number, depth: number, target: AudioParam) => {
    const o = c.createOscillator();
    o.frequency.value = hz;
    o.connect(gain(depth)).connect(target);
    srcs.push(o);
  };
  const every = (fn: () => void, minS: number, maxS: number) => {
    const tick = () => {
      fn();
      timers.push(window.setTimeout(tick, rand(minS, maxS) * 1000));
    };
    tick();
  };

  if (kind === "white") {
    loop("white").connect(filt("lowpass", 4500)).connect(gain(0.3)).connect(out);
  } else if (kind === "nature") {
    // Ocean: two layers of swelling surf with sweeping cutoff
    [0, 1].forEach((layer) => {
      const lp = filt("lowpass", 400);
      const g = gain(0.05);
      loop(layer ? "brown" : "pink").connect(lp).connect(g).connect(out);
      every(() => {
        const t = c.currentTime + layer * rand(2, 4);
        const up = rand(2.5, 4), down = rand(4, 6.5), peak = rand(0.55, 0.9);
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(peak, t + up);
        g.gain.exponentialRampToValueAtTime(0.06, t + up + down);
        lp.frequency.cancelScheduledValues(t);
        lp.frequency.setValueAtTime(350, t);
        lp.frequency.exponentialRampToValueAtTime(rand(1400, 2400), t + up);
        lp.frequency.exponentialRampToValueAtTime(320, t + up + down);
      }, 8, 12);
    });
    loop("brown").connect(filt("lowpass", 180)).connect(gain(0.25)).connect(out);
  } else if (kind === "stream") {
    // Babbling brook: several bandpassed noise voices with quick random flutter
    loop("brown").connect(filt("lowpass", 300)).connect(gain(0.2)).connect(out);
    [650, 1100, 1700, 2600, 3800].forEach((f, i) => {
      const bp = filt("bandpass", f, 3.5);
      const g = gain(0.12);
      loop(i % 2 ? "white" : "pink").connect(bp).connect(g).connect(out);
      lfo(rand(0.4, 1.8), 0.08, g.gain);
      every(() => {
        const t = c.currentTime;
        bp.frequency.setTargetAtTime(f * rand(0.8, 1.25), t, 0.08);
      }, 0.12, 0.4);
    });
  } else if (kind === "rain") {
    // Rain: soft steady hiss + individual droplets + distant rumble
    loop("pink").connect(filt("highpass", 900)).connect(filt("lowpass", 7000)).connect(gain(0.35)).connect(out);
    loop("brown").connect(filt("lowpass", 250)).connect(gain(0.18)).connect(out);
    const white = noise(c, "white");
    const dropBus = gain(0.5);
    dropBus.connect(out);
    every(() => {
      const base = c.currentTime + 0.05;
      for (let k = 0; k < 14; k++) {
        const t = base + Math.random() * 0.25;
        const s = c.createBufferSource();
        s.buffer = white;
        const bp = filt("bandpass", rand(1800, 6500), rand(4, 10));
        const g = gain(0);
        const amp = rand(0.15, 0.7);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(amp, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.001, t + rand(0.03, 0.09));
        s.connect(bp).connect(g).connect(dropBus);
        s.start(t, Math.random() * 5, 0.12);
      }
    }, 0.25, 0.25);
  } else {
    // Singing bowls: inharmonic partials with beating, struck at random intervals (no melody)
    const bowlBus = gain(0.9);
    bowlBus.connect(out);
    const drone = filt("lowpass", 500);
    loop("pink").connect(drone).connect(gain(0.03)).connect(out);
    const bases = [146.8, 174.6, 196, 220, 261.6];
    const ratios = [1, 2.76, 5.4, 8.93];
    const strike = (first: boolean) => {
      const t = c.currentTime + (first ? 0.1 : 0);
      const f0 = bases[Math.floor(Math.random() * bases.length)] ?? 196;
      const vel = rand(0.5, 1);
      ratios.forEach((r, i) => {
        const len = 18 / (1 + i * 0.9);
        [0, rand(0.8, 2.2)].forEach((det) => {
          const o = c.createOscillator();
          o.type = "sine";
          o.frequency.value = f0 * r + det;
          const g = gain(0);
          const a = (0.07 * vel) / (i + 1);
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(a, t + 0.015 + i * 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + len);
          o.connect(g).connect(bowlBus);
          o.start(t);
          o.stop(t + len + 0.1);
        });
      });
      // soft mallet contact
      const s = c.createBufferSource();
      s.buffer = noise(c, "pink");
      const g = gain(0);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      s.connect(filt("bandpass", f0 * 4, 2)).connect(g).connect(bowlBus);
      s.start(t, 0, 0.2);
    };
    let first = true;
    every(() => {
      strike(first);
      first = false;
    }, 9, 15);
  }

  srcs.forEach((s) => s.start());
  active = {
    stop: () => {
      timers.forEach((t) => clearTimeout(t));
      timers.length = 0;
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
  // stop scheduling immediately, fade out, then tear down
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  setTimeout(() => a.stop(), 600);
}
