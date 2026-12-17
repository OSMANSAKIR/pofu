// Renders pofu-promo.html frame by frame (seeking the GSAP timeline), then encodes an MP4 with ffmpeg.
//   node render.mjs out/             -> out/frames/*.png + out/pofu-promo.mp4 (1080x1920, 30 fps)
//   node render.mjs out/ 0 12.9 27   -> only stills at those seconds (for a quick look)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const FPS = 30, here = path.dirname(fileURLToPath(import.meta.url));
const [outDir = "out", ...stills] = process.argv.slice(2);
mkdirSync(path.join(outDir, "frames"), { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });   // the installed Chrome, no browser download
const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
page.on("pageerror", e => { console.error("page error:", e.message); process.exitCode = 1; });
await page.goto("file://" + path.join(here, "pofu-promo.html") + "?t=0");
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
await page.waitForTimeout(800);   // icon font and web font settle
const duration = await page.evaluate(() => tl.duration());

const shot = async (t, file) => { await page.evaluate(s => { window.seekTo(s); }, t); await page.screenshot({ path: file }); };   // return nothing: the timeline object is too big to send back
if (stills.length) {
  for (const t of stills) await shot(+t, path.join(outDir, `still-${t}.png`));
  console.log("stills:", stills.join(", "), "of", duration.toFixed(2), "s");
} else {
  const n = Math.round(duration * FPS);
  for (let i = 0; i <= n; i++) {
    await shot(i / FPS, path.join(outDir, "frames", `f${String(i).padStart(4, "0")}.png`));
    if (i % 90 === 0) console.log(`frame ${i}/${n}`);
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(outDir, "frames", "f%04d.png"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "slow", "-movflags", "+faststart", path.join(outDir, "pofu-promo.mp4")]);
  console.log("wrote", path.join(outDir, "pofu-promo.mp4"));
}
await browser.close();
