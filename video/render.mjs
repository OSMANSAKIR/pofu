// Renders pofu-promo.html frame by frame (seeking the GSAP timeline), then encodes an MP4 with ffmpeg,
// with out/music.wav (from music.mjs) as its sound when that file exists.
//   node render.mjs out                    -> out/pofu-promo.mp4      (9:16, 1080x1920, 30 fps)
//   node render.mjs out --aspect=4x3       -> out/pofu-promo-4x3.mp4  (4:3, 1440x1080)
//   node render.mjs out 0 8.1 23.5         -> only stills at those seconds (for a quick look)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const FPS = 30, here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), wide = args.includes("--aspect=4x3");
const [outDir = "out", ...stills] = args.filter(a => !a.startsWith("--"));
const name = wide ? "pofu-promo-4x3" : "pofu-promo", frames = path.join(outDir, `frames-${name}`);
mkdirSync(frames, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });   // the installed Chrome, no browser download
const page = await browser.newPage({ viewport: wide ? { width: 720, height: 540 } : { width: 540, height: 960 }, deviceScaleFactor: 2 });
page.on("pageerror", e => { console.error("page error:", e.message); process.exitCode = 1; });
await page.goto("file://" + path.join(here, "pofu-promo.html") + "?t=0" + (wide ? "&aspect=4x3" : ""));
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
await page.waitForTimeout(800);   // icon font and web font settle
const duration = await page.evaluate(() => tl.duration());

const shot = async (t, file) => { await page.evaluate(s => { window.seekTo(s); }, t); await page.screenshot({ path: file }); };   // return nothing: the timeline object is too big to send back
if (stills.length) {
  for (const t of stills) await shot(+t, path.join(outDir, `still-${name}-${t}.png`));
  console.log("stills:", stills.join(", "), "of", duration.toFixed(2), "s");
} else {
  const n = Math.round(duration * FPS);
  for (let i = 0; i <= n; i++) {
    await shot(i / FPS, path.join(frames, `f${String(i).padStart(4, "0")}.png`));
    if (i % 90 === 0) console.log(`frame ${i}/${n}`);
  }
  const music = path.join(outDir, "music.wav"), sound = existsSync(music) ? ["-i", music, "-c:a", "aac", "-b:a", "192k", "-shortest"] : [];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(frames, "f%04d.png"), ...sound,
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "slow", "-movflags", "+faststart", path.join(outDir, `${name}.mp4`)]);
  console.log("wrote", path.join(outDir, `${name}.mp4`), sound.length ? "with music" : "silent");
}
await browser.close();
