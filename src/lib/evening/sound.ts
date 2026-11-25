export type SoundKind = "nature" | "stream" | "rain" | "white" | "healing";
export const SOUNDS: { id: SoundKind; label: string; variants: string[] }[] = [
  { id: "healing", label: "疗愈", variants: ["藏式颂钵", "水晶钵", "风铃", "雨棒", "锣声", "疗愈合奏"] },
  { id: "nature", label: "海浪", variants: ["远海", "礁石", "夜潮", "浅滩", "深海"] },
  { id: "stream", label: "溪流", variants: ["小溪", "山涧", "泉眼", "林间", "远处瀑布"] },
  { id: "rain", label: "雨声", variants: ["细雨", "屋檐", "雨林", "窗边", "夜雨"] },
  { id: "white", label: "白噪声", variants: ["柔白", "粉噪", "棕噪", "暗噪", "风扇"] },
];
export const isSoundKind = (v: unknown): v is SoundKind => SOUNDS.some((s) => s.id === v);
export const variantCount = (k: SoundKind) => SOUNDS.find((s) => s.id === k)?.variants.length ?? 1;
export const variantName = (k: SoundKind, v: number) => {
  const list = SOUNDS.find((s) => s.id === k)?.variants ?? [];
  return list[v % Math.max(1, list.length)] ?? "";
};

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
const pickOf = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)] as T;

/** Synthesised, melody-free soundscapes. Returns true only if audio is actually running. */
export async function startSound(kind: SoundKind, volume: number, variant = 0): Promise<boolean> {
  let c: AudioContext;
  try {
    c = getCtx();
  } catch {
    return false;
  }
  stopSound();
  const v = variant % variantCount(kind);
  const out = c.createGain();
  out.connect(master as GainNode);
  const srcs: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  const loop = (color: Color) => {
    const s = c.createBufferSource();
    s.buffer = noise(c, color);
    s.loop = true;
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
  const gain = (x: number) => {
    const g = c.createGain();
    g.gain.value = x;
    return g;
  };
  const lfo = (hz: number, depth: number, target: AudioParam) => {
    const o = c.createOscillator();
    o.frequency.value = hz;
    o.connect(gain(depth)).connect(target);
    srcs.push(o);
  };
  const every = (fn: () => void, minS: number, maxS: number, delay = 0) => {
    const tick = () => {
      fn();
      timers.push(window.setTimeout(tick, rand(minS, maxS) * 1000));
    };
    timers.push(window.setTimeout(tick, delay * 1000));
  };
  /** short filtered noise burst (drop, bead, click) */
  const burst = (dest: AudioNode, t: number, f: number, q: number, amp: number, dur: number) => {
    const s = c.createBufferSource();
    s.buffer = noise(c, "white");
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(filt("bandpass", f, q)).connect(g).connect(dest);
    s.start(t, Math.random() * 5, dur + 0.05);
  };
  /** struck metal: inharmonic partials with slow beating */
  const ring = (dest: AudioNode, t: number, f0: number, ratios: number[], amp: number, len: number, attack = 0.015) => {
    ratios.forEach((r, i) => {
      const l = len / (1 + i * 0.8);
      [0, rand(0.6, 2)].forEach((det) => {
        const o = c.createOscillator();
        o.frequency.value = f0 * r + det;
        const g = gain(0);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(amp / (i + 1), t + attack + i * 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + l);
        o.connect(g).connect(dest);
        o.start(t);
        o.stop(t + l + 0.1);
      });
    });
  };

  if (kind === "white") {
    const P: [Color, number, number][] = [["white", 4500, 0.3], ["pink", 6000, 0.5], ["brown", 1200, 0.9], ["brown", 400, 1.1], ["pink", 1800, 0.6]];
    const [col, lp, g] = P[v] ?? P[0]!;
    const gg = gain(g);
    loop(col).connect(filt("lowpass", lp)).connect(gg).connect(out);
    if (v === 4) lfo(5.5, 0.03, gg.gain);
  } else if (kind === "nature") {
    // [swell min s, max s, peak cutoff, rumble, peak gain]
    const P = [[9, 13, 1800, 0.25, 0.7], [5, 8, 3200, 0.15, 0.9], [11, 16, 1200, 0.35, 0.6], [6, 9, 2600, 0.08, 0.5], [13, 19, 800, 0.5, 0.8]];
    const [mn, mx, peakF, rumble, peak] = P[v] ?? P[0]!;
    [0, 1].forEach((layer) => {
      const lp = filt("lowpass", 400);
      const g = gain(0.05);
      loop(layer ? "brown" : "pink").connect(lp).connect(g).connect(out);
      every(() => {
        const t = c.currentTime;
        const up = rand(mn! * 0.3, mn! * 0.45), down = rand(mn! * 0.5, mx! * 0.55), pk = peak! * rand(0.7, 1);
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(Math.max(0.02, g.gain.value), t);
        g.gain.linearRampToValueAtTime(pk, t + up);
        g.gain.exponentialRampToValueAtTime(0.05, t + up + down);
        lp.frequency.cancelScheduledValues(t);
        lp.frequency.setValueAtTime(320, t);
        lp.frequency.exponentialRampToValueAtTime(peakF! * rand(0.8, 1.2), t + up);
        lp.frequency.exponentialRampToValueAtTime(300, t + up + down);
      }, mn!, mx!, layer * rand(2, 5));
    });
    loop("brown").connect(filt("lowpass", 180)).connect(gain(rumble!)).connect(out);
  } else if (kind === "stream") {
    // [band scale, flutter speed, voices, low gain, q]
    const P = [[1, 1, 5, 0.15, 3.5], [1.3, 1.6, 6, 0.1, 4], [1.6, 2.2, 3, 0.05, 6], [0.9, 0.7, 4, 0.12, 2.5], [0.5, 0.5, 6, 0.45, 1.2]];
    const [sc, sp, n, low, q] = P[v] ?? P[0]!;
    loop("brown").connect(filt("lowpass", 300)).connect(gain(low!)).connect(out);
    [650, 1100, 1700, 2600, 3800, 5200].slice(0, n).forEach((f0, i) => {
      const f = f0 * sc!;
      const bp = filt("bandpass", f, q);
      const g = gain(0.11);
      loop(i % 2 ? "white" : "pink").connect(bp).connect(g).connect(out);
      lfo(rand(0.4, 1.8) * sp!, 0.07, g.gain);
      every(() => bp.frequency.setTargetAtTime(f * rand(0.8, 1.25), c.currentTime, 0.08 / sp!), 0.12 / sp!, 0.4 / sp!);
    });
  } else if (kind === "rain") {
    // [drops per 250ms, fmin, fmax, hiss, rumble, dropAmp]
    const P = [[10, 2500, 6500, 0.3, 0.12, 0.4], [4, 600, 1800, 0.15, 0.1, 0.9], [26, 2000, 8000, 0.5, 0.2, 0.35], [8, 3000, 7000, 0.2, 0.05, 0.6], [14, 1500, 5000, 0.4, 0.35, 0.3]];
    const [n, fmin, fmax, hiss, rumble, amp] = P[v] ?? P[0]!;
    loop("pink").connect(filt("highpass", 900)).connect(filt("lowpass", 7000)).connect(gain(hiss!)).connect(out);
    loop("brown").connect(filt("lowpass", 250)).connect(gain(rumble!)).connect(out);
    const bus = gain(0.5);
    bus.connect(out);
    every(() => {
      const base = c.currentTime + 0.05;
      for (let k = 0; k < n!; k++) burst(bus, base + Math.random() * 0.25, rand(fmin!, fmax!), rand(4, 10), rand(0.15, 1) * amp!, rand(0.03, v === 1 ? 0.18 : 0.09));
    }, 0.25, 0.25);
  } else {
    const bus = gain(0.9);
    bus.connect(out);
    loop("pink").connect(filt("lowpass", 450)).connect(gain(0.025)).connect(out);
    const bowl = () => ring(bus, c.currentTime + 0.05, pickOf([146.8, 174.6, 196, 220, 261.6]), [1, 2.76, 5.4, 8.93], 0.07 * rand(0.5, 1), 18);
    const crystal = () => {
      const t = c.currentTime + 0.05, f = pickOf([261.6, 293.7, 329.6, 392, 440]), len = rand(14, 20);
      [1, 2, 3].forEach((h, i) => [0, rand(0.3, 1)].forEach((det) => {
        const o = c.createOscillator();
        o.frequency.value = f * h + det;
        const g = gain(0);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05 / (i * 3 + 1), t + rand(2.5, 4));
        g.gain.linearRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(bus);
        o.start(t);
        o.stop(t + len + 0.1);
      }));
    };
    const chimes = () => {
      const t0 = c.currentTime + 0.05, k = Math.floor(rand(2, 6));
      for (let i = 0; i < k; i++) ring(bus, t0 + rand(0, 1.6), rand(900, 2400), [1, 2.76, 5.4], 0.025 * rand(0.5, 1), rand(3, 6), 0.003);
    };
    const rainstick = () => {
      // wooden beads cascading: a swell of tiny woody clicks
      const t0 = c.currentTime + 0.05, dur = rand(3.5, 6), wood = filt("peaking", rand(900, 1400), 3);
      wood.gain.value = 8;
      const g = gain(1);
      wood.connect(g).connect(bus);
      const n = Math.floor(dur * 90);
      for (let i = 0; i < n; i++) {
        const x = i / n, env = Math.sin(Math.PI * Math.pow(x, 0.7));
        burst(wood, t0 + x * dur + rand(0, 0.02), rand(2500, 7500), rand(6, 14), 0.12 * env * rand(0.3, 1), rand(0.006, 0.02));
      }
    };
    const gong = () => {
      const t = c.currentTime + 0.05, f = rand(70, 95);
      ring(bus, t, f, [1, 1.52, 2.03, 2.74, 3.6, 4.4], 0.05, 22, 0.02);
      ring(bus, t + 0.4, f * 5.1, [1, 1.3, 1.7], 0.008, 10, 1.2); // shimmering bloom
    };
    const voices = [
      () => every(bowl, 9, 15),
      () => every(crystal, 10, 14),
      () => every(chimes, 5, 10),
      () => every(rainstick, 8, 12),
      () => every(gong, 16, 24),
      () => { every(bowl, 12, 18); every(chimes, 9, 16, 4); every(rainstick, 16, 24, 8); every(crystal, 20, 30, 12); },
    ];
    (voices[v] ?? voices[0]!)();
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
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  setTimeout(() => a.stop(), 600);
}
