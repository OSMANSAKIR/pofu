// Pofu drawn as SVG with the same shapes as widget.js (a 0…100 box, b = 100).
export const INK = "#2A1A14";
export const KINDS: [string, string, string, number, number, number][] = [
  ["Pofu", "#F2643F", "ears", 1, .72, .38], ["Mofu", "#5AA9F0", "bunny", .9, .72, .38], ["Lofu", "#5BC26F", "sprout", .9, .72, .4],
  ["Tofu", "#E9D3A8", "blocks", .86, .7, .16], ["Bofu", "#A07CF0", "horns", .94, .72, .34], ["Zofu", "#F4C431", "antenna", .9, .72, .38],
  ["Kofu", "#F48FB8", "cat", .92, .72, .36], ["Nofu", "#2EC4B6", "spout", 1, .56, .5], ["Rofu", "#FF9A3C", "tuft", .9, .72, .38]];
export type Mood = "happy" | "hungry" | "dirty" | "sad" | "sleep";
const FACE: Record<Mood, (string | number)[][]> = {
  happy: [["M", .3, .44], ["Q", .35, .34, .4, .44], ["M", .6, .44], ["Q", .65, .34, .7, .44], ["M", .4, .58], ["Q", .5, .7, .6, .58]],
  hungry: [["M", .35, .36], ["L", .35, .46], ["M", .65, .36], ["L", .65, .46], ["A", .5, .64, .06]],
  dirty: [["M", .3, .36], ["L", .4, .44], ["M", .7, .36], ["L", .6, .44], ["M", .42, .64], ["L", .58, .64]],
  sad: [["M", .3, .42], ["L", .4, .4], ["M", .6, .4], ["L", .7, .42], ["M", .4, .66], ["Q", .5, .56, .6, .66]],
  sleep: [["M", .3, .42], ["L", .4, .42], ["M", .6, .42], ["L", .7, .42], ["M", .46, .62], ["L", .54, .62]],
};
const tri = (x: number, y: number, w: number, h: number, fill: string) => `<polygon points="${x},${y + h} ${x + w / 2},${y} ${x + w},${y + h}" fill="${fill}"/>`;

function topOf(top: string, L: number, y: number, c: string): string {
  const at = (n: number[]) => n[L - 1], out: string[] = [];
  if (top === "ears") { const r = at([12, 17, 23]); for (const k of [-1, 1]) out.push(`<circle cx="${50 + k * (17 + r / 2)}" cy="${y + .05 * r}" r="${r / 2}" fill="${c}"/>`); }
  if (top === "bunny") { const l = at([14, 22, 30]); for (const k of [-1, 1]) out.push(`<rect x="${50 + k * 16.5 - 6.5}" y="${y - .6 * l}" width="13" height="${l}" rx="6.5" fill="${c}"/>`); }
  if (top === "cat") { const s = at([14, 20, 26]); for (const k of [-1, 1]) { const cx = 50 + k * (6 + s / 2), t = y - .7 * s;
    out.push(`<g transform="rotate(${k * 12} ${cx} ${t + s / 2})">${tri(cx - s / 2, t, s, s, c)}${tri(cx - .19 * s, t + .28 * s, .38 * s, .38 * s, "#D9568C")}</g>`); } }
  if (top === "horns") { const l = at([8, 13, 20]); for (const k of [-1, 1]) { const cx = 50 + k * (18 + .35 * l); out.push(tri(cx - .35 * l, y - .75 * l, .7 * l, l, "#E3A72F")); } }
  if (top === "antenna") { const l = at([5, 8, 11]), t = y - l - 8; for (let i = 0; i < L; i++) { const cx = 50 + (i - (L - 1) / 2) * 20;
    out.push(`<rect x="${cx - 1.5}" y="${t + 10}" width="3" height="${l}" rx="1.5" fill="${INK}"/><circle cx="${cx}" cy="${t + 5}" r="5" fill="${c}"/>`); } }
  if (top === "sprout") { const l = at([8, 11, 14]), g = "#2E8B45", bot = y + 8;
    out.push(`<rect x="48.25" y="${bot - l}" width="3.5" height="${l}" rx="1.75" fill="${g}"/>`, `<ellipse cx="60" cy="${bot - 5 - .7 * l}" rx="10" ry="5" transform="rotate(-25 60 ${bot - 5 - .7 * l})" fill="${g}"/>`);
    if (L > 1) out.push(`<ellipse cx="41" cy="${bot - 4.5 - .45 * l}" rx="9" ry="4.5" transform="rotate(25 41 ${bot - 4.5 - .45 * l})" fill="${g}"/>`);
    if (L > 2) out.push(`<circle cx="50" cy="${bot - 8 - l}" r="6" fill="#F48FB8"/>`); }
  if (top === "tuft") { const n = [1, 3, 5][L - 1], sz = (i: number) => (n > 1 && i % 2 ? 15 : 12), H = n > 1 ? 15 : 12; let w = -4 * (n - 1); for (let i = 0; i < n; i++) w += sz(i);
    let x = 50 - w / 2; for (let i = 0; i < n; i++) { const s = sz(i); out.push(`<circle cx="${x + s / 2}" cy="${y - 8 + H - s / 2}" r="${s / 2}" fill="${c}"/>`); x += s - 4; } }
  if (top === "blocks") { const w = L * 11 + (L - 1) * 4; for (let i = 0; i < L; i++) out.push(`<rect x="${50 - w / 2 + i * 15}" y="${y - 10}" width="11" height="11" rx="3" fill="${c}"/>`); }
  if (top === "spout") { const r = (i: number) => 5 + 2.5 * i; let tall = 0; for (let i = 0; i < L; i++) tall += r(i) + 1.5; let t = y - tall + 3;
    for (let i = 0; i < L; i++) { out.push(`<circle cx="50" cy="${t + r(i) / 2}" r="${r(i) / 2}" fill="#5BB8F0"/>`); t += r(i) + 1.5; } }
  return out.join("");
}

function face(mood: Mood, x0: number, y0: number, w: number, h: number) {
  let d = "";
  for (const c of FACE[mood]) {
    const v = c as number[];
    if (c[0] === "A") { const cx = x0 + v[1] * w, cy = y0 + v[2] * h, r = v[3] * Math.min(w, h); d += `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}`; }
    else if (c[0] === "Q") d += `Q${x0 + v[1] * w} ${y0 + v[2] * h} ${x0 + v[3] * w} ${y0 + v[4] * h}`;
    else d += `${c[0]}${x0 + v[1] * w} ${y0 + v[2] * h}`;
  }
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** kind 0…8, L 1 baby / 2 teen / 3 adult */
export function pofuSVG(kind: number, L: number, mood: Mood = "happy") {
  const [, c, top, kw, kh, kr] = KINDS[kind], bh = kh * 100, w = kw * 100, x0 = 50 - w / 2, y0 = 92 - bh;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible;display:block">${topOf(top, L, y0, c)}
    <rect x="15" y="86" width="20" height="14" rx="7" fill="${c}"/><rect x="65" y="86" width="20" height="14" rx="7" fill="${c}"/>
    <rect x="${x0}" y="${y0}" width="${w}" height="${bh}" rx="${kr * 100}" fill="${c}"/>${face(mood, x0, y0, w, bh)}</svg>`;
}

const ZIG = "19,54 29,47 38,56 48,46 57,56 67,47 76,55 81,51";
/** the egg in the kind's color. crack 0…1 draws the zigzag on; split 0…1 flies the halves apart */
export function eggSVG(kind: number, id: string, crack = 0, split = 0) {
  const c = KINDS[kind][1], body = `<ellipse cx="50" cy="60" rx="31" ry="40" fill="${c}"/><circle cx="40" cy="44" r="6" fill="#ffffff73"/><circle cx="62" cy="66" r="4" fill="#ffffff73"/><circle cx="56" cy="33" r="5" fill="#ffffff73"/>`;
  if (!crack && !split) return `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible;display:block">${body}</svg>`;
  const top = `translate(${-12 * split} ${-30 * split}) rotate(${-30 * split} 50 54)`, o = 1 - split;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible;display:block"><defs>
      <clipPath id="${id}t"><polygon points="0,0 100,0 100,51 ${ZIG.split(" ").reverse().join(" ")} 0,54"/></clipPath>
      <clipPath id="${id}b"><polygon points="0,54 ${ZIG} 100,51 100,100 0,100"/></clipPath></defs>
    <g clip-path="url(#${id}b)" opacity="${o}" transform="translate(0 ${10 * split})">${body}</g>
    <g opacity="${o}" transform="${top}"><g clip-path="url(#${id}t)">${body}</g></g>
    <polyline points="${ZIG}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - crack}" opacity="${split ? 0 : 1}"/></svg>`;
}

export const poopSVG = `<svg viewBox="0 0 20 20" width="100%" height="100%" style="display:block"><ellipse cx="10" cy="16.5" rx="10" ry="4.5" fill="#8A5A36"/><ellipse cx="10" cy="10.5" rx="7" ry="4" fill="#8A5A36"/><circle cx="10" cy="5" r="3.5" fill="#8A5A36"/></svg>`;
