// Sound leads picture: synthesizes the track (public/music.wav) from src/timing.json, so every
// cut, tap and the hatch land on a real beat. Also writes out/pofu-promo.srt from the same caption tokens.
//   node scripts/music.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const T = JSON.parse(readFileSync(path.join(root, "src/timing.json"), "utf8"));
const SR = 44100, N = Math.round(T.duration * SR), L = new Float32Array(N), R = new Float32Array(N);
const BEAT = 60 / T.bpm;
let seed = 7; const noise = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 1073741824) - 1;   // fixed seed: same file every run

const add = (t0, dur, gain, pan, fn) => {   // fn(time since start, sample index) -> sample
  const s0 = Math.max(0, Math.round(t0 * SR)), s1 = Math.min(N, Math.round((t0 + dur) * SR)), l = gain * Math.min(1, 1 - pan), r = gain * Math.min(1, 1 + pan);
  for (let i = s0; i < s1; i++) { const v = fn((i - s0) / SR, i); L[i] += v * l; R[i] += v * r; }
};
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const kick = (t, g = 0.9) => { let ph = 0; add(t, 0.35, g, 0, x => { ph += 2 * Math.PI * (45 + 90 * Math.exp(-x / 0.04)) / SR; return Math.sin(ph) * env(x, 0.002, 0.12); }); };
const snare = (t, g = 0.32) => { let lp = 0; add(t, 0.25, g, 0, x => { const n = noise(); lp += 0.25 * (n - lp); return ((n - lp) * env(x, 0.001, 0.07) + 0.5 * Math.sin(2 * Math.PI * 190 * x) * env(x, 0.001, 0.04)); }); };
const hatEnv = (t, g, pan) => { let lp = 0; add(t, 0.06, g, pan, x => { const n = noise(); lp += 0.5 * (n - lp); return (n - lp) * env(x, 0.001, 0.018); }); };
const pluck = (t, f, g, pan) => add(t, 0.5, g, pan, x => (Math.sin(2 * Math.PI * f * x) + 0.35 * Math.sin(4 * Math.PI * f * x) + 0.12 * Math.sin(6 * Math.PI * f * x)) * env(x, 0.004, 0.16));
const bass = (t, f, g = 0.3) => add(t, BEAT * 0.95, g, 0, x => (Math.sin(2 * Math.PI * f * x) + 0.3 * Math.sin(4 * Math.PI * f * x)) * env(x, 0.01, 0.35) * Math.min(1, (BEAT * 0.95 - x) / 0.03));
const pad = (t, fs, dur, g) => fs.forEach((f, k) => add(t, dur, g, k % 2 ? 0.3 : -0.3, x => (Math.sin(2 * Math.PI * f * x) + 0.5 * Math.sin(2 * Math.PI * f * 1.003 * x)) * Math.min(1, x / 0.06) * Math.exp(-x / (dur * 0.45))));
const riser = (t0, t1, g = 0.22) => { let lp = 0, ph = 0; add(t0, t1 - t0, g, 0, x => { const p = x / (t1 - t0), n = noise(); lp += (0.02 + 0.5 * p * p) * (n - lp); ph += 2 * Math.PI * (180 + 900 * p * p) / SR; return (lp * 0.8 + 0.25 * Math.sin(ph)) * p * p; }); };
const impact = (t, g = 0.9) => { let lp = 0; add(t, 1.6, g, 0, x => { const n = noise(); lp += 0.08 * (n - lp); return Math.sin(2 * Math.PI * 50 * x) * Math.exp(-x / 0.45) + lp * 2.2 * Math.exp(-x / 0.25); }); };
const pop = t => { let ph = 0; add(t, 0.09, 0.42, 0.1, x => { ph += 2 * Math.PI * (950 - 6500 * x) / SR; return Math.sin(ph) * env(x, 0.002, 0.03); }); };
const boing = t => { let ph = 0; add(t, 0.3, 0.3, -0.1, x => { ph += 2 * Math.PI * (260 + 1700 * x + 40 * Math.sin(2 * Math.PI * 18 * x)) / SR; return Math.sin(ph) * env(x, 0.005, 0.12); }); };
const tick = (t, f = 1600) => add(t, 0.05, 0.14, 0.15, x => Math.sin(2 * Math.PI * f * x) * env(x, 0.001, 0.012));
const swish = t => { let lp = 0; add(t - 0.12, 0.24, 0.16, 0, x => { const n = noise(); lp += 0.3 * (n - lp); return lp * Math.sin(Math.PI * x / 0.24); }); };

// harmony: C · Am · F · G, one chord per bar
const n = s => 440 * 2 ** ((s - 69) / 12);
const CHORDS = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], ROOTS = [36, 33, 29, 31];
const ARP = [0, 1, 2, 1, 3, 2, 1, 2];
const chordAt = t => Math.floor(t / (4 * BEAT)) % 4;
const arpNote = (t, i) => n(CHORDS[chordAt(t)][ARP[i % 8]] + 12);

for (let i = 0; i * BEAT / 2 < T.duration - 0.01; i++) {   // 8th notes
  const t = i * BEAT / 2, onBeat = i % 2 === 0, beat = Math.floor(i / 2);
  const intro = t < T.drop, out = t >= T.endCard, seam = t >= T.loopSeam;
  // plucked arpeggio: the whole way, brighter after the drop, sparse on the end card, back to the intro for the loop
  if (seam || !out || onBeat) pluck(t, arpNote(t, i), intro || seam ? 0.1 : out ? 0.07 : 0.13, i % 2 ? 0.35 : -0.35);
  if (out) continue;
  if (t >= T.drop - BEAT / 2 && t < T.drop) continue;   // the gap right before the drop
  if (onBeat && (t >= 2.5 || beat % 2 === 0)) kick(t, intro ? 0.6 : 0.9);
  if (!intro && onBeat && beat % 2 === 1) snare(t);
  if (t >= 2.5 && (!onBeat || !intro)) hatEnv(t, intro ? 0.07 : onBeat ? 0.06 : 0.1, 0.25);
  if (!intro && onBeat) bass(t, n(ROOTS[chordAt(t)]));
}
for (let b = 0; b * 4 * BEAT < T.drop; b++) pad(b * 4 * BEAT, CHORDS[b % 4].map(n), 4 * BEAT, 0.035);
riser(T.drop - 2, T.drop - 0.05);
impact(T.drop); impact(T.endCard, 0.55);
pad(T.endCard, [60, 64, 67, 72].map(n), T.duration - T.endCard, 0.06);
T.taps.forEach(pop); T.grow.forEach(boing); T.tiles.forEach((t, i) => tick(t, 1400 + 60 * i)); T.moods.forEach(t => tick(t, 1100));
T.cuts.filter(t => t > 0 && t !== T.drop && t !== T.endCard).forEach(swish);

// master: gentle limiter, fade the tail into the loop seam
let peak = 0, sq = 0; for (let i = 0; i < N; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); sq += L[i] * L[i] + R[i] * R[i]; }
// phones play social video near -14 LUFS: lift the mix to about -15 dBFS RMS and let tanh round off the peaks
const rms = Math.sqrt(sq / (2 * N)), drive = Math.min(10 ** (-15 / 20) / rms, 4 / peak); peak = 0.95 / drive;
const out = Buffer.alloc(44 + N * 4), w = (o, s) => out.write(s, o);
w(0, "RIFF"); out.writeUInt32LE(36 + N * 4, 4); w(8, "WAVE"); w(12, "fmt "); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); w(36, "data"); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / (0.02 * SR)), k = 0.95 / peak;
  out.writeInt16LE(Math.round(Math.tanh(L[i] * k * 1.2) * 0.89 * fade * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.tanh(R[i] * k * 1.2) * 0.89 * fade * 32767), 46 + i * 4);
}
mkdirSync(path.join(root, "public"), { recursive: true });
writeFileSync(path.join(root, "public/music.wav"), out);

// sidecar captions: the same tokens the video burns in
const stamp = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
const srt = T.captions.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(c.to)}\n${c.words.join(" ")}\n`).join("\n");
mkdirSync(path.join(root, "out"), { recursive: true });
writeFileSync(path.join(root, "out/pofu-promo.srt"), srt);
console.log(`music.wav ${T.duration}s @ ${T.bpm} bpm, drop at ${T.drop}s · pofu-promo.srt ${T.captions.length} cues`);
