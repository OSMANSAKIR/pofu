import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/Nunito";
import { z } from "zod";
import {
  Heart, BowlFood, TennisBall, Fire, Plus, GithubLogo, Broom, MoonStars, CloudRain, Phone as PhoneIcon, EnvelopeSimple, Notepad, MusicNotes,
  Camera, CloudSun, Lightbulb, MapTrifold, BookOpen, CalendarBlank, ChatCircle, GearSix, Compass, Wallet, Clock,
} from "@phosphor-icons/react";
import { eggSVG, pofuSVG, poopSVG, type Mood } from "./pofu";
import TIMING from "./timing.json";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });

export const promoSchema = z.object({
  tag: z.string(), hook: z.tuple([z.string(), z.string(), z.string()]), ask: z.string(), reply: z.string(),
  endLines: z.tuple([z.string(), z.string()]), builtWith: z.string(), url: z.string(),
});
export type PromoProps = z.infer<typeof promoSchema>;

const INK = "#1E120D", CORAL = "#FF7A59", ACCENT = "#D9452A", PAPER = "#F6F3EF", ZOFU = 5;
const T = TIMING;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── time helpers: everything is a pure function of the frame ─────────────────────────────
const useTime = () => { const frame = useCurrentFrame(); const { fps } = useVideoConfig(); return { t: frame / fps, fps }; };
const sp = (t: number, at: number, fps: number, config = { damping: 12, stiffness: 180 }) => spring({ frame: (t - at) * fps, fps, config });
const pop = (t: number, at: number, fps: number, from = 0.3) => interpolate(sp(t, at, fps, { damping: 10, stiffness: 220 }), [0, 1], [from, 1]);
/** the launch-video reveal: snaps to full at `at` with a 1.18 → 1 micro-overshoot over 0.18s */
const snap = (t: number, at: number) => interpolate(t, [at, at + 0.18], [1.18, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

const Svg: React.FC<{ html: string; style?: React.CSSProperties }> = ({ html, style }) => <div style={style} dangerouslySetInnerHTML={{ __html: html }} />;
const abs = (s: React.CSSProperties): React.CSSProperties => ({ position: "absolute", ...s });

// ── captions (caption-animation): per-word pop on the beat, one active-word highlight, center band ──
const Captions: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const page = T.captions.find(c => t >= c.from && t < c.to);
  if (!page) return null;
  const starts = page.words.map((_, i) => page.from + i * page.step);
  const active = starts.reduce((a, s, i) => (t >= s ? i : a), -1);
  const outline = `0 0 0 ${INK}, ${[...Array(16)].map((_, k) => `${(5 * Math.cos(k * Math.PI / 8)).toFixed(1)}px ${(5 * Math.sin(k * Math.PI / 8)).toFixed(1)}px 0 ${INK}`).join(", ")}, 0 10px 24px rgba(0,0,0,.35)`;
  return (
    <div style={abs({ left: 90, right: 120, top: 1190, textAlign: "center", fontFamily, fontWeight: 900, fontSize: 80, lineHeight: 1.12, letterSpacing: -0.5 })}>
      {page.words.map((w, i) => {
        const p = sp(t, starts[i], fps, { damping: 12, stiffness: 260 });
        return (
          <span key={i} style={{ display: "inline-block", margin: "0 16px", opacity: t >= starts[i] ? interpolate(p, [0, 0.4], [0, 1], clamp) : 0,
            transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`, color: i === active ? "#FFD43B" : "#FFFFFF", textShadow: outline }}>{w}</span>
        );
      })}
    </div>
  );
};

// ── the Pofu widget, built at its real 162 pt and scaled ───────────────────────────────────
type WidgetState = { title: string; pet: React.ReactNode; bubble?: React.ReactNode; bubbleAt?: number; buttons: "warm" | "feed"; poop?: boolean; tapAt?: number };
const Widget: React.FC<{ t: number; fps: number; s: WidgetState }> = ({ t, fps, s }) => {
  const tap = s.tapAt === undefined ? 0 : interpolate(t, [s.tapAt - 0.15, s.tapAt, s.tapAt + 0.25], [0, 1, 0], clamp);
  const press = s.tapAt === undefined ? 1 : interpolate(t, [s.tapAt - 0.05, s.tapAt, s.tapAt + 0.12], [1, 0.92, 1], clamp);
  const ring = s.tapAt === undefined ? 0 : interpolate(t, [s.tapAt, s.tapAt + 0.45], [0, 1], clamp);
  return (
    <div style={abs({ left: 0, top: 0, width: 162, height: 162, borderRadius: 24, background: "#fff", boxShadow: "0 6px 18px rgba(30,18,13,.12)", fontFamily })}>
      <div style={abs({ left: 18, top: 13, fontSize: 19, fontWeight: 900, color: INK, whiteSpace: "nowrap", letterSpacing: -0.2 })}>{s.title}</div>
      <div style={abs({ left: 44, top: 40, width: 70, height: 70 })}>
        {s.pet}
        {s.poop && <Svg html={poopSVG} style={abs({ left: 60, top: 56, width: 14, height: 14 })} />}
        {s.bubble && (
          <div style={abs({ left: 72, top: 2, width: 26, height: 26, borderRadius: 13, background: "#F1EEEC", display: "grid", placeItems: "center", color: ACCENT,
            transform: `scale(${s.bubbleAt === undefined ? 1 : pop(t, s.bubbleAt, fps, 0)})` })}>{s.bubble}</div>
        )}
      </div>
      <div style={abs({ left: 14, right: 14, bottom: 14, height: 34, display: "flex", gap: 8 })}>
        <div style={{ flex: 1, borderRadius: 999, background: "#1A1A1A", color: "#fff", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transform: `scale(${press})` }}>
          {s.buttons === "warm" ? <><Fire weight="fill" size={15} />Warm</> : <><BowlFood weight="fill" size={15} />Feed</>}
        </div>
        {s.buttons === "feed" && <div style={{ width: 34, borderRadius: 17, border: "1.5px solid #D9D4D0", display: "grid", placeItems: "center", color: "#1A1A1A" }}><TennisBall weight="bold" size={16} /></div>}
      </div>
      {/* the finger: a dot that presses, and a ring that spreads */}
      <div style={abs({ left: 58, top: 116, width: 40, height: 40, borderRadius: 20, background: "rgba(30,18,13,.28)", border: "3px solid rgba(255,255,255,.9)", opacity: tap, transform: `scale(${1.3 - 0.3 * tap})` })} />
      <div style={abs({ left: 58, top: 116, width: 40, height: 40, borderRadius: 20, border: "3px solid rgba(30,18,13,.35)", opacity: ring > 0 ? 1 - ring : 0, transform: `scale(${1 + 1.3 * ring})` })} />
    </div>
  );
};

// ── a phone with a Home Screen; zoom 0 = whole phone, 1 = on the widget ────────────────────
const APPS: [string, React.FC<any>, string][] = [["#34C759", PhoneIcon, "Phone"], ["#0A84FF", EnvelopeSimple, "Mail"], ["#FF9F0A", Notepad, "Notes"], ["#5E5CE6", MusicNotes, "Music"],
  ["#FF375F", Camera, "Camera"], ["#30B0C7", CloudSun, "Weather"], ["#FFD60A", Lightbulb, "Ideas"], ["#64D2FF", MapTrifold, "Maps"],
  ["#BF5AF2", BookOpen, "Books"], ["#FF6B35", CalendarBlank, "Calendar"], ["#32D74B", ChatCircle, "Messages"], ["#8E8E93", GearSix, "Settings"],
  ["#0A84FF", Compass, "Browser"], ["#FF453A", Heart, "Health"], ["#AC8E68", Wallet, "Wallet"], ["#5AC8FA", Clock, "Clock"]];
const SLOTS = [[2, 0], [3, 0], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
const Phone: React.FC<{ t: number; fps: number; zoom: number; appsAt?: number; widgetAt?: number; widget: WidgetState }> = ({ t, fps, zoom, appsAt, widgetAt, widget }) => {
  const Z = interpolate(zoom, [0, 1], [2, 5]), px = interpolate(zoom, [0, 1], [240, 540 - 84 * 5]), py = interpolate(zoom, [0, 1], [300, 760 - 126 * 5]);
  const app = (i: number, [c, Icon]: [string, React.FC<any>, string]) => (
    <div style={{ width: 50, height: 50, borderRadius: 13, background: c, display: "grid", placeItems: "center", color: "#fff",
      transform: `scale(${appsAt === undefined ? 1 : pop(t, appsAt + i * 0.025, fps, 0)})` }}><Icon weight="bold" size={26} /></div>
  );
  return (
    <div style={abs({ left: px, top: py, width: 300, height: 620, transform: `scale(${Z})`, transformOrigin: "0 0", borderRadius: 54, background: "#121212", padding: 10, fontFamily })}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 44, overflow: "hidden", background: "linear-gradient(170deg, #C7D3FF 0%, #F7CFE3 60%, #FFE0CC 100%)" }}>
        <div style={abs({ left: 95, top: 11, width: 90, height: 26, borderRadius: 99, background: "#000" })} />
        <div style={abs({ left: 28, top: 14, fontSize: 14, fontWeight: 800, color: INK })}>9:41</div>
        {SLOTS.map(([c, r], i) => (
          <div key={i} style={abs({ left: 16 + c * 66, top: 58 + r * 78 })}>{app(i, APPS[i])}
            <div style={{ width: 66, marginLeft: -8, textAlign: "center", fontSize: 9, fontWeight: 700, color: "#3A2E2A", marginTop: 3 }}>{APPS[i][2]}</div></div>
        ))}
        <div style={abs({ left: 10, right: 10, bottom: 12, height: 76, borderRadius: 30, background: "rgba(255,255,255,.45)" })}>
          {APPS.slice(12).map((a, i) => <div key={i} style={abs({ left: 13 + i * 66, top: 13 })}>{app(12 + i, a)}</div>)}
        </div>
        <div style={abs({ left: 16, top: 58, width: 116, height: 116, transform: `scale(${widgetAt === undefined ? 1 : pop(t, widgetAt, fps, 0.2)})` })}>
          <div style={abs({ left: 0, top: 0, width: 162, height: 162, transform: `scale(${116 / 162})`, transformOrigin: "0 0" })}><Widget t={t} fps={fps} s={widget} /></div>
        </div>
      </div>
    </div>
  );
};

const pet = (L: number, mood: Mood = "happy", style: React.CSSProperties = {}) => <Svg html={pofuSVG(ZOFU, L, mood)} style={{ ...abs({ left: 0, top: 0, width: "100%", height: "100%", transformOrigin: "50% 100%" }), ...style }} />;
const Flash: React.FC<{ t: number; at: number; peak?: number }> = ({ t, at, peak = 0.9 }) => {
  const o = interpolate(t, [at, at + 0.25], [peak, 0], clamp);
  return o > 0 && t >= at ? <AbsoluteFill style={{ background: "#fff", opacity: o }} /> : null;
};

// ── the shots ──────────────────────────────────────────────────────────────────────────
const Hook: React.FC<{ t: number; p: PromoProps }> = ({ t, p }) => (   // static on purpose: frame 0 reads at once, and the last frame matches it
  <AbsoluteFill style={{ background: CORAL, fontFamily, color: INK }}>
    <div style={abs({ left: 90, top: 250, padding: "14px 30px", borderRadius: 999, background: INK, color: "#fff", fontWeight: 800, fontSize: 34 })}>{p.tag}</div>
    <div style={abs({ left: 90, top: 340, fontWeight: 800, fontSize: 70, letterSpacing: -1.5 })}>{p.hook[0]}</div>
    <div style={abs({ left: 86, top: 420, fontWeight: 900, fontSize: 128, letterSpacing: -4, lineHeight: 1, whiteSpace: "nowrap" })}>{p.hook[1]}</div>
    <div style={abs({ left: 86, top: 548, fontWeight: 900, fontSize: 128, letterSpacing: -4, lineHeight: 1 })}>{p.hook[2]}</div>
    <Svg html={eggSVG(ZOFU, "hk")} style={abs({ left: 410, top: 790, width: 260, height: 260, transformOrigin: "50% 100%", transform: `rotate(${7 * Math.sin(2 * Math.PI * t)}deg)` })} />
  </AbsoluteFill>
);

const Ask: React.FC<{ t: number; fps: number; p: PromoProps }> = ({ t, fps, p }) => {
  const typed = Math.max(0, Math.min(p.ask.length, Math.floor((t - 2.6) / 0.018)));
  const press = interpolate(t, [5.2, 5.25, 5.37], [1, 0.93, 1], clamp), finger = interpolate(t, [5.08, 5.25, 5.45], [0, 1, 0], clamp);
  const punch = interpolate(sp(t, 4.35, fps, { damping: 13, stiffness: 220 }), [0, 1], [1, 1.04]);   // a punch-in when the reply lands
  return (
    <AbsoluteFill style={{ background: PAPER, fontFamily, color: INK, transform: `scale(${punch})`, transformOrigin: "50% 60%" }}>
      <div style={abs({ left: 90, top: 250, fontWeight: 900, fontSize: 96, letterSpacing: -2.5, lineHeight: 1.05 })}>One message.<br /><span style={{ color: ACCENT }}>One pocket pet.</span></div>
      <div style={abs({ right: 120, top: 540, maxWidth: 760, padding: "34px 40px", borderRadius: "52px 52px 16px 52px", background: INK, color: "#fff", fontWeight: 700, fontSize: 46, lineHeight: 1.3,
        transform: `scale(${pop(t, 2.5, fps, 0.85)})`, transformOrigin: "100% 100%" })}>
        {p.ask.slice(0, typed)}<span style={{ visibility: "hidden" }}>{p.ask.slice(typed)}</span>
      </div>
      {t >= 4.25 && <div style={abs({ left: 90, top: 960, fontWeight: 800, fontSize: 30, letterSpacing: 3, color: "#8A7F79", textTransform: "uppercase", opacity: interpolate(t, [4.25, 4.45], [0, 1], clamp) })}>Claude</div>}
      {t >= 4.35 && (
        <div style={abs({ left: 90, top: 1010, width: 780, padding: 36, borderRadius: "52px 52px 52px 16px", background: "#fff", boxShadow: "0 20px 60px rgba(30,18,13,.08)",
          transform: `scale(${pop(t, 4.35, fps, 0.88)})`, transformOrigin: "0 0" })}>
          <div style={{ fontWeight: 700, fontSize: 42, lineHeight: 1.3 }}>{p.reply}</div>
          <div style={{ display: "flex", gap: 28, alignItems: "center", marginTop: 28 }}>
            <div style={{ width: 140, height: 140, borderRadius: 36, border: "3px solid #EDE7E2", display: "grid", placeItems: "center" }}>
              <Svg html={eggSVG(ZOFU, "th")} style={{ width: 96, height: 96, transformOrigin: "50% 100%", transform: `rotate(${8 * Math.sin(2 * Math.PI * 2 * t)}deg)` }} />
            </div>
            <div style={{ flex: 1, height: 104, borderRadius: 999, background: INK, color: "#fff", fontWeight: 800, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, transform: `scale(${press})` }}>
              <Plus weight="bold" size={40} />Add widget</div>
          </div>
          <div style={abs({ left: 470, top: 300, width: 92, height: 92, borderRadius: 46, background: "rgba(30,18,13,.28)", border: "6px solid rgba(255,255,255,.9)", opacity: finger })} />
        </div>
      )}
    </AbsoluteFill>
  );
};

const PhoneShot: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const zoom = interpolate(sp(t, 6.0, fps, { damping: 16, stiffness: 120 }), [0, 1], [0, 1]);
  const crack = interpolate(t, [7.0, 7.85], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }), split = interpolate(t, [8.0, 8.45], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const wiggle = t > 6.8 && t < 7.4 ? 10 * Math.sin(2 * Math.PI * 4.5 * (t - 6.8)) * (1 - (t - 6.8) / 0.6) : 0;
  const shake = t > 7.5 && t < 8.0 ? 1.6 * Math.sin(2 * Math.PI * 22 * t) : 0;
  const hatched = t >= T.drop;
  const petNode = <>
    {split < 1 && <Svg html={eggSVG(ZOFU, "pw", crack, split)} style={abs({ left: 0, top: 0, width: 70, height: 70, transformOrigin: "50% 100%", transform: `translateX(${shake}px) rotate(${wiggle}deg)` })} />}
    {hatched && pet(1, "happy", { transform: `scale(${0.8 * snap(t, T.drop)})` })}
  </>;
  const title = !hatched ? (t >= 6.8 && t < 7.6 ? "It wiggled!" : "Egg") : "Zofu is happy";
  return (
    <AbsoluteFill style={{ background: "linear-gradient(165deg, #FFE2D6 0%, #E7E2FF 100%)" }}>
      <Phone t={t} fps={fps} zoom={zoom} appsAt={5.5} widgetAt={5.62} widget={{ title, pet: petNode, buttons: hatched ? "feed" : "warm", tapAt: T.taps[1],
        bubble: hatched ? <Heart weight="fill" size={15} /> : undefined, bubbleAt: 8.3 }} />
      <Flash t={t} at={T.drop} />
    </AbsoluteFill>
  );
};

const Grow: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const L = t >= T.grow[1] ? 3 : t >= T.grow[0] ? 2 : 1, at = [9.0, ...T.grow][L - 1];
  const sq = sp(t, at, fps, { damping: 7, stiffness: 260 }), sx = interpolate(sq, [0, 1], [1.25, 1]), sy = interpolate(sq, [0, 1], [0.75, 1]), size = [0.8, 0.9, 1][L - 1];
  const label = ["1 antenna", "2 antennae", "3 antennae"][L - 1];
  return (
    <AbsoluteFill style={{ background: "#FFF1C9", fontFamily }}>
      <div style={abs({ left: 0, right: 0, top: 250, display: "flex", justifyContent: "center" })}>
        <div style={{ padding: "16px 36px", borderRadius: 999, background: INK, color: "#fff", fontWeight: 900, fontSize: 48, transform: `scale(${pop(t, at, fps, 0.7)})` }}>{label}</div>
      </div>
      <div style={abs({ left: 260, top: 400, width: 560, height: 560 })}>{pet(L, "happy", { transform: `scale(${size * sx}, ${size * sy})` })}</div>
    </AbsoluteFill>
  );
};

const Hungry: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const rumble = t > 11.45 && t < 11.95 ? 10 * Math.sin(2 * Math.PI * 14 * t) * (1 - (t - 11.45) / 0.5) : 0;
  const drop = (at: number) => interpolate(sp(t, at, fps, { damping: 9, stiffness: 200 }), [0, 1], [-700, 0]);
  return (
    <AbsoluteFill style={{ background: "#E6ECFF" }}>
      <div style={abs({ left: 230, top: 380, width: 560, height: 560, transform: `translateX(${rumble}px)` })}>{pet(3, "hungry")}</div>
      <div style={abs({ left: 690, top: 300, width: 170, height: 170, borderRadius: 85, background: "#fff", display: "grid", placeItems: "center", color: ACCENT, boxShadow: "0 12px 30px rgba(30,18,13,.1)",
        transform: `scale(${pop(t, 10.75, fps, 0)})` })}><BowlFood weight="fill" size={96} /></div>
      {t >= 11.0 && <Svg html={poopSVG} style={abs({ left: 720, top: 880, width: 90, height: 90, transform: `translateY(${drop(11.0)}px)` })} />}
      {t >= 11.25 && <Svg html={poopSVG} style={abs({ left: 820, top: 900, width: 70, height: 70, transform: `translateY(${drop(11.25)}px)` })} />}
    </AbsoluteFill>
  );
};

const FeedShot: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const fed = t >= 12.4, hop = fed ? interpolate(sp(t, 12.4, fps, { damping: 6, stiffness: 160 }), [0, 1], [1, 0]) : 0;
  const style = { transform: `translateY(${-14 * hop}px) rotate(${9 * hop}deg)` };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(165deg, #FFE2D6 0%, #E7E2FF 100%)" }}>
      <Phone t={t} fps={fps} zoom={1} widget={{ title: !fed ? "Zofu is hungry" : t < 13.0 ? "Yum!" : "Zofu is happy", buttons: "feed", tapAt: T.taps[2],
        pet: pet(3, fed ? "happy" : "hungry", style), bubble: fed ? <Heart weight="fill" size={15} /> : <BowlFood weight="fill" size={15} />, bubbleAt: fed ? 12.45 : 11.9 }} />
    </AbsoluteFill>
  );
};

const MOODS: [number, Mood, string, React.FC<any>][] = [[1, "hungry", "Hungry", BowlFood], [2, "sad", "Bored", CloudRain], [4, "dirty", "Dirty", Broom], [8, "sleep", "Asleep", MoonStars]];
const Moods: React.FC<{ t: number; fps: number }> = ({ t, fps }) => (
  <AbsoluteFill style={{ background: PAPER, fontFamily }}>
    {MOODS.map(([kind, mood, label, Icon], i) => (
      <div key={i} style={abs({ left: 100 + (i % 2) * 440, top: 300 + Math.floor(i / 2) * 440, width: 400, height: 400, borderRadius: 56, background: "#fff", boxShadow: "0 12px 30px rgba(30,18,13,.06)",
        transform: `scale(${t >= T.moods[i] ? pop(t, T.moods[i], fps, 0.3) : 0})` })}>
        <Svg html={pofuSVG(kind, 3, mood)} style={abs({ left: 80, top: 40, width: 240, height: 240 })} />
        {mood === "dirty" && <Svg html={poopSVG} style={abs({ left: 300, top: 236, width: 44, height: 44 })} />}
        <div style={abs({ right: 36, top: 36, color: ACCENT })}><Icon weight="fill" size={56} /></div>
        <div style={abs({ left: 0, right: 0, bottom: 34, textAlign: "center", fontWeight: 900, fontSize: 52, color: INK })}>{label}</div>
      </div>
    ))}
  </AbsoluteFill>
);

const NAMES = ["Pofu", "Mofu", "Lofu", "Tofu", "Bofu", "Zofu", "Kofu", "Nofu", "Rofu"];
const Nine: React.FC<{ t: number; fps: number }> = ({ t, fps }) => (
  <AbsoluteFill style={{ background: PAPER, fontFamily }}>
    {NAMES.map((name, i) => {
      const wave = interpolate(t, [15.9 + i * 0.06, 16.05 + i * 0.06, 16.25 + i * 0.06], [0, -30, 0], clamp);
      return (
        <div key={i} style={abs({ left: 105 + (i % 3) * 296, top: 240 + Math.floor(i / 3) * 296, width: 270, height: 270, borderRadius: 48, background: "#fff", boxShadow: "0 10px 26px rgba(30,18,13,.06)",
          transform: `scale(${t >= T.tiles[i] ? pop(t, T.tiles[i], fps, 0.3) : 0})` })}>
          <Svg html={pofuSVG(i, 3)} style={abs({ left: 50, top: 22, width: 170, height: 170, transform: `translateY(${wave}px)` })} />
          <div style={abs({ left: 0, right: 0, bottom: 22, textAlign: "center", fontWeight: 900, fontSize: 44, color: INK })}>{name}</div>
        </div>
      );
    })}
  </AbsoluteFill>
);

const Lock: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const rise = (at: number) => ({ opacity: interpolate(t, [at, at + 0.2], [0, 1], clamp), transform: `translateY(${interpolate(sp(t, at, fps), [0, 1], [40, 0])}px)` });
  const punch = interpolate(sp(t, 17.25, fps, { damping: 13, stiffness: 220 }), [0, 1], [1, 1.05]);
  const r = 74, C = 2 * Math.PI * r;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(170deg, #2B2350 0%, #7A3A63 55%, #FF7A59 100%)", fontFamily, color: "#fff", transform: `scale(${punch})`, transformOrigin: "50% 40%" }}>
      <div style={abs({ left: 0, right: 0, top: 300, textAlign: "center", fontWeight: 700, fontSize: 44, opacity: 0.9 })}>Thursday, December 17</div>
      <div style={abs({ left: 0, right: 0, top: 350, textAlign: "center", fontWeight: 800, fontSize: 270, lineHeight: 1, letterSpacing: -6 })}>9:41</div>
      <div style={abs({ left: 120, top: 700, width: 560, height: 200, borderRadius: 40, background: "rgba(255,255,255,.16)", padding: "30px 36px", ...rise(16.6) })}>
        <div style={{ fontWeight: 900, fontSize: 46 }}>Zofu</div>
        <div style={{ fontWeight: 700, fontSize: 40, opacity: 0.85, marginTop: 4 }}>hungry · food 40%</div>
        <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,.25)", marginTop: 20 }}><div style={{ width: "40%", height: "100%", borderRadius: 7, background: "#fff" }} /></div>
      </div>
      <div style={abs({ left: 720, top: 700, width: 200, height: 200, borderRadius: 100, background: "rgba(255,255,255,.16)", ...rise(16.75) })}>
        <svg width={200} height={200} style={{ position: "absolute", left: 0, top: 0, transform: "rotate(-90deg)" }}>
          <circle cx={100} cy={100} r={r} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth={16} />
          <circle cx={100} cy={100} r={r} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" strokeDasharray={`${0.4 * C} ${C}`} />
        </svg>
        <div style={abs({ left: 0, right: 0, top: 58, display: "grid", placeItems: "center" })}><BowlFood weight="fill" size={80} /></div>
      </div>
    </AbsoluteFill>
  );
};

const NoApp: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const zoom = interpolate(t, [18.0, 19.0], [0.25, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(165deg, #FFE2D6 0%, #E7E2FF 100%)" }}>
      <Phone t={t} fps={fps} zoom={zoom} widget={{ title: "Zofu is happy", buttons: "feed", pet: pet(3), bubble: <Heart weight="fill" size={15} /> }} />
    </AbsoluteFill>
  );
};

const End: React.FC<{ t: number; fps: number; p: PromoProps }> = ({ t, fps, p }) => {
  const rise = (at: number) => ({ opacity: interpolate(t, [at, at + 0.2], [0, 1], clamp), transform: `translateY(${interpolate(sp(t, at, fps), [0, 1], [36, 0])}px)` });
  return (
    <AbsoluteFill style={{ background: CORAL, fontFamily, color: INK }}>
      <div style={abs({ left: 340, top: 330, width: 400, height: 400 })}>{pet(3, "happy", { transform: `scale(${snap(t, T.endCard)})` })}</div>
      <div style={abs({ left: 0, right: 0, top: 750, textAlign: "center", fontWeight: 900, fontSize: 240, lineHeight: 1, letterSpacing: -10, ...rise(19.1) })}>Pofu</div>
      <div style={abs({ left: 90, right: 120, top: 1020, textAlign: "center", fontWeight: 800, fontSize: 56, lineHeight: 1.2, ...rise(19.3) })}>{p.endLines[0]}<br />{p.endLines[1]}</div>
      <div style={abs({ left: 90, right: 120, top: 1190, textAlign: "center", fontWeight: 700, fontSize: 34, opacity: 0.85 * interpolate(t, [19.45, 19.65], [0, 1], clamp) })}>{p.builtWith}</div>
      <div style={abs({ left: 0, right: 0, top: 1280, display: "flex", justifyContent: "center", ...rise(19.6) })}>
        <div style={{ display: "flex", gap: 16, alignItems: "center", padding: "24px 40px", borderRadius: 999, background: INK, color: "#fff", fontWeight: 800, fontSize: 44 }}><GithubLogo weight="fill" size={48} />{p.url}</div>
      </div>
      <Flash t={t} at={T.endCard} peak={0.6} />
    </AbsoluteFill>
  );
};

// ── the cut list (uneven on purpose) ─────────────────────────────────────────────────────
export const Promo: React.FC<PromoProps> = (p) => {
  const { t, fps } = useTime();
  const shot = T.cuts.reduce((a, c, i) => (t >= c ? i : a), 0);
  const seam = interpolate(t, [T.loopSeam, T.duration - 0.1], [0, 1], clamp);   // the last frame is the first frame again
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("music.wav")} />
      {shot === 0 && <Hook t={t} p={p} />}
      {shot === 1 && <Ask t={t} fps={fps} p={p} />}
      {(shot === 2 || shot === 3) && <PhoneShot t={t} fps={fps} />}
      {shot === 4 && <Grow t={t} fps={fps} />}
      {shot === 5 && <Hungry t={t} fps={fps} />}
      {shot === 6 && <FeedShot t={t} fps={fps} />}
      {shot === 7 && <Moods t={t} fps={fps} />}
      {shot === 8 && <Nine t={t} fps={fps} />}
      {shot === 9 && <Lock t={t} fps={fps} />}
      {shot === 10 && <NoApp t={t} fps={fps} />}
      {shot === 11 && <End t={t} fps={fps} p={p} />}
      {seam > 0 && <AbsoluteFill style={{ opacity: seam }}><Hook t={t} p={p} /></AbsoluteFill>}
      <Captions t={t} fps={fps} />
    </AbsoluteFill>
  );
};
