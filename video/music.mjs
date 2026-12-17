// A warm lo-fi bed for the promo, synthesized: electric-piano chords (FM), soft brushed drums, round bass,
// a little kalimba, vinyl crackle, tape wobble and a small room reverb. No beeps.
// Tempo is set so the hatch (8.1 s) and the outro (18.9 s) fall on bar lines: 12 beats of 0.675 s = 8.1 s.
//   node music.mjs out   -> out/music.wav
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const outDir = process.argv[2] || "out", SR = 44100, DUR = 23.7, N = Math.round(DUR * SR);
const BEAT = 0.675, BAR = 4 * BEAT, HATCH = 8.1, OUTRO = 18.9;   // 88.9 BPM
const TAPS = [5.95, 14.05], GROW = [9.8, 11.25], HUNGRY = 13.0, FED = 14.3, TILES = 16.65;   // moments in pofu-promo.html
const dry = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)];
let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;   // fixed seed: same file every run
const noise = () => rnd() * 2 - 1;
const midi = m => 440 * 2 ** ((m - 69) / 12);
const wobble = t => 1 + 0.0022 * Math.sin(2 * Math.PI * 0.45 * t) + 0.0008 * Math.sin(2 * Math.PI * 2.7 * t);   // tape: slow drift + a little flutter

// add a voice: fn(time since start, absolute time) -> sample; send = how much goes to the reverb
const add = (t0, dur, gain, pan, send, fn) => {
  const s0 = Math.max(0, Math.round(t0 * SR)), s1 = Math.min(N, Math.round((t0 + dur) * SR)), gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
  for (let i = s0; i < s1; i++) { const v = fn((i - s0) / SR, i / SR); dry[0][i] += v * gl; dry[1][i] += v * gr; wet[0][i] += v * gl * send; wet[1][i] += v * gr * send; }
};

// electric piano: one FM pair per note, the bright attack fades into a round tone; a soft tremolo
const keys = (t0, m, dur, g, pan = 0) => { const f = midi(m); let pc = 0, pm = 0;
  add(t0, dur + 1.2, g, pan, 0.35, (x, at) => { const w = wobble(at); pm += 2 * Math.PI * f * w / SR; pc += 2 * Math.PI * f * w / SR;
    const idx = 0.35 + 1.6 * Math.exp(-x / 0.25), env = Math.min(1, x / 0.006) * Math.exp(-x / 1.4) * (x < dur ? 1 : Math.exp(-(x - dur) / 0.18));
    return Math.sin(pc + idx * Math.sin(pm)) * env * (1 + 0.12 * Math.sin(2 * Math.PI * 4.2 * at)); }); };
const chord = (t0, ms, dur, g) => ms.forEach((m, k) => keys(t0 + k * 0.012, m, dur, g, (k / (ms.length - 1) - 0.5) * 0.5));   // a soft roll, low to high
// warm pad underneath: two slightly detuned sines per note, slow in and out
const pad = (t0, ms, dur, g) => ms.forEach((m, k) => { const f = midi(m); let a = 0, b = 0;
  add(t0, dur, g, k % 2 ? 0.25 : -0.25, 0.5, (x, at) => { const w = wobble(at); a += 2 * Math.PI * f * w / SR; b += 2 * Math.PI * f * 1.004 * w / SR;
    return (Math.sin(a) + Math.sin(b)) * 0.5 * Math.min(1, x / 0.6, (dur - x) / 0.6); }); });
const bass = (t0, m, dur, g = 0.26) => { const f = midi(m); let p = 0;
  add(t0, dur, g, 0, 0, (x, at) => { p += 2 * Math.PI * f * wobble(at) / SR; return (Math.sin(p) + 0.18 * Math.sin(2 * p)) * Math.min(1, x / 0.02, (dur - x) / 0.06) * Math.exp(-x / 1.2); }); };
// kalimba: a sine with a quick inharmonic ping on top
const kalimba = (t0, m, g = 0.09, pan = 0.2) => { const f = midi(m);
  add(t0, 1.4, g, pan, 0.45, (x, at) => { const w = wobble(at); return (Math.sin(2 * Math.PI * f * w * x) * Math.exp(-x / 0.55) + 0.35 * Math.sin(2 * Math.PI * f * 4.07 * x) * Math.exp(-x / 0.07)) * Math.min(1, x / 0.003); }); };
// soft drums, all low-passed
const kick = (t0, g = 0.55) => { let p = 0; add(t0, 0.4, g, 0, 0, x => { p += 2 * Math.PI * (48 + 40 * Math.exp(-x / 0.035)) / SR; return Math.sin(p) * Math.exp(-x / 0.2) * Math.min(1, x / 0.004); }); };
const snare = (t0, g = 0.2) => { let lp = 0, hp = 0; add(t0, 0.3, g, 0.05, 0.4, x => { const n = noise(); lp += 0.35 * (n - lp); hp += 0.08 * (lp - hp);
  return (lp - hp) * 1.6 * Math.exp(-x / 0.11) + 0.4 * Math.sin(2 * Math.PI * 185 * x) * Math.exp(-x / 0.05); }); };
const brush = (t0, g = 0.045, pan = -0.3) => { let lp = 0; add(t0, 0.12, g, pan, 0.15, x => { const n = noise(); lp += 0.5 * (n - lp); return (n - lp) * Math.min(1, x / 0.008) * Math.exp(-x / 0.045); }); };
const tock = t0 => add(t0, 0.08, 0.1, 0.1, 0.3, x => (Math.sin(2 * Math.PI * 540 * x) + 0.4 * Math.sin(2 * Math.PI * 1310 * x)) * Math.exp(-x / 0.022));   // a soft wooden tap
const swell = (t0, t1, ms, g) => ms.forEach((m, k) => { const f = midi(m); let p = 0;   // a "reversed piano" rising into the hatch
  add(t0, t1 - t0, g, k % 2 ? 0.3 : -0.3, 0.6, (x, at) => { p += 2 * Math.PI * f * wobble(at) / SR; return Math.sin(p + 0.8 * Math.sin(p)) * (x / (t1 - t0)) ** 2.2; }); });

// harmony, one chord per bar: Fmaj7 · Em7 · Dm7 · Cmaj7, the hatch and the outro both land on Cmaj7
const CHORDS = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 66], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]], ROOTS = [41, 40, 38, 36];
const MELODY = { 4: [[0.5, 69], [1, 72], [2.5, 76], [3, 74]], 5: [[0.5, 71], [1, 74], [2.5, 79], [3, 76]], 6: [[0.5, 69], [1, 72], [2.5, 77], [3, 76]] };
for (let bar = 0; bar * BAR < DUR; bar++) {
  const t = bar * BAR, c = CHORDS[bar % 4], groove = t >= HATCH - 0.01 && t < OUTRO - 0.01;
  pad(t, c.slice(0, 4), BAR + 0.4, 0.03);
  if (t >= OUTRO - 0.01) { chord(t, [48, 52, 55, 59, 62, 67], DUR - t, 0.12); bass(t, 36, DUR - t, 0.22); continue; }   // the end rings out on Cmaj9
  chord(t, c, BEAT * 2.2, groove ? 0.11 : 0.12);
  chord(t + 2.5 * BEAT, c.slice(1), BEAT * 1.3, groove ? 0.08 : 0.07);
  for (const [b, m] of MELODY[bar] || []) keys(t + b * BEAT, m + 12, BEAT * 0.9, 0.09, 0.25);
  if (!groove) continue;
  bass(t, ROOTS[bar % 4], BEAT * 1.6); bass(t + 2.5 * BEAT, ROOTS[bar % 4] + 7, BEAT * 1.2, 0.22);
  for (const b of [0, 1.5]) kick(t + b * BEAT);
  if (bar % 2) kick(t + 3.5 * BEAT, 0.32);
  for (const b of [1, 3]) snare(t + b * BEAT);
  for (let e = 0; e < 8; e++) brush(t + (Math.floor(e / 2) + (e % 2 ? 0.62 : 0)) * BEAT, e % 2 ? 0.035 : 0.05, e % 2 ? 0.3 : -0.3);   // swung 8ths
}
swell(HATCH - 1.0, HATCH, [60, 64, 67, 71], 0.05);
[79, 84, 88].forEach((m, k) => kalimba(HATCH + k * 0.09, m, 0.1, -0.2 + 0.2 * k));   // the hatch
GROW.forEach(t => { kalimba(t, 84, 0.08); kalimba(t + 0.12, 88, 0.07); });
kalimba(HUNGRY, 86, 0.07); kalimba(HUNGRY + 0.18, 83, 0.06);
kalimba(FED, 84, 0.08); kalimba(FED + 0.1, 88, 0.07); kalimba(FED + 0.2, 91, 0.06);
[72, 74, 76, 79, 81, 84, 86, 88, 91].forEach((m, i) => kalimba(TILES + i * 0.08, m, 0.045, (i / 8 - 0.5) * 0.8));   // one note per Pofu
[88, 86, 84, 79].forEach((m, k) => kalimba(OUTRO + 0.4 + k * 0.36, m, 0.08));
TAPS.forEach(tock);

// vinyl: sparse crackle and a faint hiss over everything
for (let i = 0; i < N; i++) {
  let v = noise() * 0.0035;
  if (rnd() < 22 / SR) { const amp = 0.03 + 0.08 * rnd(), len = 30 + Math.floor(rnd() * 90); for (let k = 0; k < len && i + k < N; k++) { const c = amp * noise() * Math.exp(-k / 18); dry[0][i + k] += c; dry[1][i + k] += c * 0.8; } }
  dry[0][i] += v; dry[1][i] += v;
}

// small room reverb (Schroeder: 4 damped combs, 2 allpasses) on the send
const reverb = x => { const out = new Float32Array(N), combs = [1557, 1617, 1491, 1422].map(d => ({ d, buf: new Float32Array(d), i: 0, lp: 0 }));
  const aps = [225, 556].map(d => ({ d, buf: new Float32Array(d), i: 0 }));
  for (let n = 0; n < N; n++) { let s = 0;
    for (const c of combs) { const y = c.buf[c.i]; c.lp += 0.4 * (y - c.lp); c.buf[c.i] = x[n] + c.lp * 0.8; c.i = (c.i + 1) % c.d; s += y; }
    for (const a of aps) { const b = a.buf[a.i], y = -s + b; a.buf[a.i] = s + b * 0.5; a.i = (a.i + 1) % a.d; s = y; }
    out[n] = s * 0.25; }
  return out; };
const rv = [reverb(wet[0]), reverb(wet[1])];

// master: mix, warm low-pass, level to a calm loudness, round the peaks, fade the end
const L = new Float32Array(N), R = new Float32Array(N); let lpL = 0, lpR = 0, sq = 0;
for (let i = 0; i < N; i++) { lpL += 0.55 * (dry[0][i] + rv[0][i] * 0.9 - lpL); lpR += 0.55 * (dry[1][i] + rv[1][i] * 0.9 - lpR); L[i] = lpL; R[i] = lpR; sq += lpL * lpL + lpR * lpR; }
const gain = 10 ** (-16 / 20) / Math.sqrt(sq / (2 * N));
const wav = Buffer.alloc(44 + N * 4), w = (o, s) => wav.write(s, o);
w(0, "RIFF"); wav.writeUInt32LE(36 + N * 4, 4); w(8, "WAVE"); w(12, "fmt "); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); w(36, "data"); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, i / (0.08 * SR), (N - i) / (1.2 * SR));
  wav.writeInt16LE(Math.round(Math.tanh(L[i] * gain) * 0.95 * fade * 32767), 44 + i * 4);
  wav.writeInt16LE(Math.round(Math.tanh(R[i] * gain) * 0.95 * fade * 32767), 46 + i * 4);
}
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, "music.wav"), wav);
console.log(`music.wav ${DUR}s, ${(60 / BEAT).toFixed(1)} BPM, hatch on bar ${Math.round(HATCH / BAR) + 1}, outro on bar ${Math.round(OUTRO / BAR) + 1}`);
