// Pofu: a pocket pet that lives on the Home Screen. Feed it, play with it, clean up after it.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const INK = P("#1A1A1A", "#EFEFEF"), FACE_INK = "#2A1A14", DIRT = P("#8A5A36", "#C9935F");
const { t, second, main, quiet, box, root: base } = system({ accent: P("#D9452A", "#FF7A59") });
const H = 3600000, FOOD_H = 12, JOY_H = 16, POOP_H = 4 * H;   // a full belly lasts 12 h, a full mood 16 h, a mess every 4 h
// 9 kinds of Pofu: name, body color, top (what grows on its head), body width, height and roundness
const KINDS = [
  ["Pofu", "#F2643F", "ears", 1, .72, .38], ["Mofu", "#5AA9F0", "bunny", .9, .72, .38], ["Lofu", "#5BC26F", "sprout", .9, .72, .4],
  ["Tofu", "#E9D3A8", "blocks", .86, .7, .16], ["Bofu", "#A07CF0", "horns", .94, .72, .34], ["Zofu", "#F4C431", "antenna", .9, .72, .38],
  ["Kofu", "#F48FB8", "cat", .92, .72, .36], ["Nofu", "#2EC4B6", "spout", 1, .56, .5], ["Rofu", "#FF9A3C", "tuft", .9, .72, .38]];
const kindOf = s => KINDS[s.kind ?? 0];
const SHORT = { happy: "happy", fine: "okay", hungry: "hungry", dirty: "dirty", sad: "bored", sleep: "asleep", gone: "gone", egg: "an egg" };
const EMOTE = { happy: "heart", hungry: "bowl-food", dirty: "broom", sad: "cloud-rain", sleep: "moon-stars" };   // the bubble over its head
const LOG = { feed: ["Meal", "bowl-food"], play: ["Playtime", "tennis-ball"], clean: ["Clean-up", "broom"], warm: ["Warmed up", "fire"], egg: ["An egg arrived", "egg"] };
const STAGES = ["Egg", "Baby", "Teen", "Adult"];

const meterOf = (m, rate, now) => Math.ceil(Math.max(0, Math.min(100, m.v - Math.max(0, now - (m.at || now)) / (rate * H) * 100)) / 10) * 10;   // in steps of 10, so the picture changes only at the steps that timeline draws. In the egg (at is ahead) it waits
const stepsOf = (m, rate) => Array.from({ length: 10 }, (_, k) => (m.at || 0) + (m.v - k * 10) / 100 * rate * H + 1000);   // when the meter falls to each step
const food = ctx => meterOf(ctx.state.food, FOOD_H, ctx.now), joy = ctx => meterOf(ctx.state.joy, JOY_H, ctx.now);
const poops = ctx => Math.max(0, Math.min(3, Math.floor((ctx.now - (ctx.state.cleanAt || ctx.now)) / POOP_H)));
const clean = ctx => Math.max(0, 100 - 34 * poops(ctx));
const zeroAt = s => (s.food.at || 0) + s.food.v / 100 * FOOD_H * H;   // when the belly is empty
const gone = ctx => ctx.state.born > 0 && ctx.now > zeroAt(ctx.state) + DAY;   // a whole day hungry: Pofu leaves
const hourOf = ctx => Number(formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const ageOf = ctx => dayOf(ctx.now, ctx.timeZone) - dayOf(ctx.state.born || ctx.now, ctx.timeZone);
const stageOf = ctx => { const a = ageOf(ctx); return a < 1 ? 0 : a < 3 ? 1 : a < 7 ? 2 : 3; };   // day 1 egg, 2-3 baby, 4-7 teen, then adult
const fresh = ctx => ctx.state.say && ctx.now - ctx.state.sayAt < 60000;
const titleOf = ctx => { const m = moodOf(ctx); return m === "egg" ? "Egg" : kindOf(ctx.state)[0] + " is " + SHORT[m]; };   // the egg keeps its secret
const moodOf = ctx => { if (gone(ctx)) return "gone"; if (!stageOf(ctx)) return "egg"; const h = hourOf(ctx), f = food(ctx), j = joy(ctx), p = poops(ctx);
  if ((h >= 23 || h < 7) && !fresh(ctx)) return "sleep";
  return f < 40 ? "hungry" : p >= 2 ? "dirty" : j < 40 ? "sad" : f >= 70 && j >= 70 && p === 0 ? "happy" : "fine"; };
const hatch = ctx => { const s = ctx.state; if (s.born) return;
  const met = s.met || [], left = KINDS.map((_, i) => i).filter(i => !met.includes(i)), pool = left.length ? left : KINDS.map((_, i) => i).filter(i => i !== s.kind);
  const kind = pool[Math.floor(ctx.now / 1000) % pool.length];   // a new egg brings a Pofu you have not met yet
  const d = new Date(ctx.now), out = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();   // it hatches at midnight; the meters start then
  Object.assign(s, { kind, met: [...met, kind].filter((k, i, a) => a.indexOf(k) === i), born: ctx.now, food: { v: 60, at: out }, joy: { v: 50, at: out }, cleanAt: out, log: [{ k: "egg", at: ctx.now }], days: {}, say: "", sayAt: 0, hop: 0 }); };
const busy = ctx => { hatch(ctx); if (gone(ctx)) return true; if (!stageOf(ctx)) { note(ctx, null, "Still an egg"); return true; } return false; };
const note = (ctx, k, say) => { const s = ctx.state; s.say = say; s.sayAt = ctx.now; s.hop = s.hop === 1 ? -1 : 1; if (!k) return;
  s.log = [{ k, at: ctx.now }, ...s.log].slice(0, 12);
  const today = dayOf(ctx.now, ctx.timeZone); s.days[today] = (s.days[today] || 0) + 1;
  for (const d of Object.keys(s.days)) if (+d < today - 30) delete s.days[d]; };

// The face: eyes and mouth as 1 stroked Path over the body, in 0...1 of the body's frame
const FACE = {
  happy: [["M", .3, .44], ["Q", .35, .34, .4, .44], ["M", .6, .44], ["Q", .65, .34, .7, .44], ["M", .4, .58], ["Q", .5, .7, .6, .58]],
  fine: [["M", .35, .36], ["L", .35, .46], ["M", .65, .36], ["L", .65, .46], ["M", .43, .6], ["Q", .5, .65, .57, .6]],
  hungry: [["M", .35, .36], ["L", .35, .46], ["M", .65, .36], ["L", .65, .46], ["M", .56, .64], ["A", .5, .64, .06, 0, 360]],
  dirty: [["M", .3, .36], ["L", .4, .44], ["M", .7, .36], ["L", .6, .44], ["M", .42, .64], ["L", .58, .64]],
  sad: [["M", .3, .42], ["L", .4, .4], ["M", .6, .4], ["L", .7, .42], ["M", .4, .66], ["Q", .5, .56, .6, .66]],
  sleep: [["M", .3, .42], ["L", .4, .42], ["M", .6, .42], ["L", .7, .42], ["M", .46, .62], ["L", .54, .62]],
};
const poop = d => ZStack({ align: "bottom", width: d, height: d }, Ellipse({ fill: DIRT, width: d, height: d * .45 }), Ellipse({ fill: DIRT, width: d * .7, height: d * .4, offset: { y: -d * .3 } }), Circle({ fill: DIRT, width: d * .35, height: d * .35, offset: { y: -d * .62 } }));
const tri = (w, h, c) => Path({ d: [["M", 0, 1], ["L", .5, 0], ["L", 1, 1], ["Z"]], fill: c, width: w, height: h });
// What grows on its head, at level L: 1 baby, 2 teen, 3 adult. Each kind grows more of it, or longer
const topOf = (top, L, b, bh, c) => { const y = b - b * .08 - bh, at = n => [0, n[0], n[1], n[2]][L] * b;   // y: where the head starts
  const two = (sp, node) => HStack({ spacing: sp, offset: { y } }, node(), node());
  const many = (n, sp, node, up) => HStack({ align: "bottom", spacing: sp, offset: { y: y - up } }, Array.from({ length: n }, (_, i) => node(i)));
  return { ears: () => { const r = at([.12, .17, .23]); return two(b * .34, () => Circle({ fill: c, width: r, height: r, offset: { y: -r * .45 } })); },
    bunny: () => { const l = at([.14, .22, .3]); return two(b * .2, () => Capsule({ fill: c, width: b * .13, height: l, offset: { y: -l * .6 } })); },
    cat: () => { const s = at([.14, .2, .26]);   // the base sinks into the head and each ear tips outward, so it grows from the head, not floats above it
      return HStack({ spacing: b * .12, offset: { y } }, [-1, 1].map(k => ZStack({ align: "bottom", offset: { y: -s * .7 }, rotation: k * 12 }, tri(s, s, c), ZStack({ offset: { y: -s * .34 } }, tri(s * .38, s * .38, "#D9568C"))))); },
    horns: () => { const l = at([.08, .13, .2]); return two(b * .36, () => ZStack({ offset: { y: -l * .75 } }, tri(l * .7, l, "#E3A72F"))); },
    antenna: () => { const l = at([.05, .08, .11]); return many(L, b * .1, () => VStack({ spacing: 0 }, Circle({ fill: c, width: b * .1, height: b * .1 }), Capsule({ fill: P("#2A1A14", "#E8E2D8"), width: b * .03, height: l })), l + b * .08); },
    sprout: () => { const l = at([.08, .11, .14]), g = "#2E8B45";
      return ZStack({ align: "bottom", width: b * .5, height: l + b * .14, offset: { y: y - l - b * .06 } }, Capsule({ fill: g, width: b * .035, height: l }),
        Ellipse({ fill: g, width: b * .2, height: b * .1, rotation: -25, offset: { x: b * .1, y: -l * .7 } }),
        L > 1 ? Ellipse({ fill: g, width: b * .18, height: b * .09, rotation: 25, offset: { x: -b * .09, y: -l * .45 } }) : null,
        L > 2 ? Circle({ fill: "#F48FB8", width: b * .12, height: b * .12, offset: { y: -l - b * .02 } }) : null); },
    tuft: () => many([0, 1, 3, 5][L], -b * .04, i => Circle({ fill: c, width: b * (i % 2 ? .15 : .12), height: b * (i % 2 ? .15 : .12) }), b * .08),
    blocks: () => many(L, b * .04, () => RoundedRectangle({ radius: b * .03, fill: c, width: b * .11, height: b * .11 }), b * .1),
    spout: () => { const r = i => b * (.05 + .025 * i), tall = Array.from({ length: L }, (_, i) => r(i) + b * .015).reduce((a, v) => a + v, 0);
      return VStack({ spacing: b * .015, offset: { y: y - tall + b * .03 } }, Array.from({ length: L }, (_, i) => Circle({ fill: "#5BB8F0", width: r(i), height: r(i) }))); },
  }[top](); };
// The egg: the kind's own color, with pale spots, so you can guess who is inside
const eggOf = (b, c) => ZStack({ align: "bottom", width: b, height: b, label: "Yumurta" }, Ellipse({ fill: c, width: b * .62, height: b * .8 }),
  Circle({ fill: "#FFFFFF73", width: b * .12, height: b * .12, offset: { x: -b * .1, y: -b * .5 } }), Circle({ fill: "#FFFFFF73", width: b * .08, height: b * .08, offset: { x: b * .12, y: -b * .3 } }),
  Circle({ fill: "#FFFFFF73", width: b * .1, height: b * .1, offset: { x: b * .06, y: -b * .62 } }));
const pet = (ctx, d) => { const mood = moodOf(ctx), L = stageOf(ctx), b = d * [.72, .72, .8, .88][L], n = mood === "gone" || mood === "egg" ? 0 : poops(ctx), [name, c, top, kw, kh, kr] = kindOf(ctx.state), bh = b * kh;
  const body = mood === "gone"
    ? Ellipse({ fill: { color: INK, opacity: 0.15 }, width: b * .6, height: b * .78, label: "Empty nest" })
    : mood === "egg" ? eggOf(b, c)
    : ZStack({ align: "top", width: b, height: b, label: name + " " + SHORT[mood] }, topOf(top, L, b, bh, c),
      VStack({ ...FULL, frameAlign: "bottom" }, HStack({ spacing: b * .3 }, Capsule({ fill: c, width: b * .2, height: b * .14 }), Capsule({ fill: c, width: b * .2, height: b * .14 }))),
      ZStack({ width: b * kw, height: bh, offset: { y: b - b * .08 - bh } }, RoundedRectangle({ radius: b * kr, fill: c }),
        Path({ d: FACE[mood], stroke: FACE_INK, lineWidth: Math.max(2, b * .045), lineCap: "round", width: b * kw, height: bh })));
  const hop = ctx.state.hop || 0;   // a tap tips it to one side; the next timeline entry springs it back
  const drawn = ZStack({ id: "pet-" + (ctx.state.kind ?? 0) + "-" + L + (mood === "gone" ? "-x" : ""), transition: "scale", rotation: hop * 9, offset: { y: hop ? -b * .06 : 0 },
    animation: { curve: "bouncy", value: hop } }, body);
  const e = EMOTE[mood], bub = 28;
  return ZStack({ align: "bottomTrailing", width: d, height: d }, ZStack({ align: "bottomLeading", width: d, height: d }, drawn),   // leaves the top right free for the bubble
    HStack({ spacing: 2, hidden: !n, label: n === 1 ? "1 poop" : n + " poops" }, Array.from({ length: Math.max(1, n) }, () => poop(d * .16))),
    VStack({ ...FULL, frameAlign: "topTrailing", offset: { x: 16, y: -6 } }, Icon(e || "heart", { font: 17, style: "fill", color: "accent", width: bub, height: bub, background: { light: "#F4F4F4", dark: "#2C2C2C" }, clip: "circle", hidden: !e, label: SHORT[mood], effect: { value: mood } }))); };
const meter = (label, v, bw) => HStack({ spacing: 8, height: 16 }, second(label, 13, { width: 66, frameAlign: "leading" }),
  ZStack({ align: "leading", width: bw, height: 8, label: label + " %" + Math.round(v) }, Capsule({ fill: { color: INK, opacity: 0.15 } }), Capsule({ fill: "accent", width: Math.max(8, bw * v / 100), hidden: v <= 0 })));
const meters = (ctx, bw) => VStack({ align: "leading", spacing: 6 }, meter("Food", food(ctx), bw), meter("Joy", joy(ctx), bw), meter("Clean", clean(ctx), bw));
const clock = (ctx, ms) => formatOf(ctx.locale, { weekday: "short", hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));

widget = {
  layout: 2,
  initialState: { born: 0, kind: 0, met: [], food: { v: 50, at: 0 }, joy: { v: 60, at: 0 }, cleanAt: 0, log: [], days: {}, say: "", sayAt: 0 },
  refreshMinutes: 360,
  async load(ctx) { hatch(ctx); },
  timeline(ctx) { const s = ctx.state, out = [], d = new Date(ctx.now), at = (n, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h).getTime() + 1000;
    out.push(...stepsOf(s.food, FOOD_H), ...stepsOf(s.joy, JOY_H), zeroAt(s) + DAY + 1000, at(1, 0), at(2, 0));   // each step of the meters, gone after a day, 1 day older
    for (let k = 1; k <= 3; k++) out.push((s.cleanAt || 0) + k * POOP_H + 1000);
    out.push(s.sayAt + 61000, at(0, 7), at(0, 23), at(1, 7), at(1, 23));
    out.push(ctx.state.sayAt + 4000);   // the tip of a tap springs back after 4 s
    return [...new Set(out)].filter(a => a > ctx.now && a < ctx.now + 2 * DAY).sort((a, b) => a - b).slice(0, 24).map(a => ({ at: a, state: { hop: 0 } })); },
  actions: {
    feed(ctx) { if (busy(ctx)) return; const f = food(ctx); if (f > 90) return note(ctx, null, "I'm full!"); ctx.state.food = { v: Math.min(100, f + 40), at: ctx.now }; note(ctx, "feed", "Yum!"); },
    play(ctx) { if (busy(ctx)) return; const f = food(ctx); if (f < 10) return note(ctx, null, "Too hungry!");
      ctx.state.joy = { v: Math.min(100, joy(ctx) + 35), at: ctx.now }; ctx.state.food = { v: Math.max(0, f - 5), at: ctx.now }; note(ctx, "play", "Wheee!"); },
    clean(ctx) { if (busy(ctx)) return; if (!poops(ctx)) return note(ctx, null, "Already clean"); ctx.state.cleanAt = ctx.now; note(ctx, "clean", "Sparkly!"); },
    warm(ctx) { hatch(ctx); if (stageOf(ctx)) return; const j = ctx.state.joy; if (j.v >= 100) return note(ctx, null, "Toasty!");   // a warm egg hatches a happier baby
      ctx.state.joy = { v: Math.min(100, j.v + 10), at: j.at }; note(ctx, "warm", "It wiggled!"); },
    again(ctx) { ctx.state.born = 0; hatch(ctx); },
  },
  render(ctx) { const W = ctx.width, Hh = ctx.height, f = ctx.family, s = ctx.state, mood = moodOf(ctx), dead = mood === "gone", egg0 = mood === "egg", stop = dead || egg0;
    const word = fresh(ctx) && !dead ? s.say : titleOf(ctx), root = { ...base, design: "rounded" }, w = W - 40, h = Hh - 40, d = 36;
    const sub = dead ? "Empty nest" : egg0 ? "Hatches tomorrow" : STAGES[stageOf(ctx)] + " · day " + (ageOf(ctx) + 1);
    const key = (action, icon, label, isMain) => Button({ action, style: "plain", hidden: stop }, Icon(icon, { label, font: 17, width: d, height: d, clip: "circle",
      ...(isMain ? { style: "fill", color: P("#FFFFFF", "#1F1F1F"), background: INK } : { style: "bold", color: INK, border: { color: { color: INK, opacity: 0.2 }, width: 1 } }) }));
    const keys = [key("feed", "bowl-food", "Feed", true), key("play", "tennis-ball", "Play"), key("clean", "broom", "Clean")];
    const egg = (o, tight) => egg0 ? main("Warm", "warm", undefined, { icon: "fire", ...(tight ? { height: d } : {}), ...o })   // the egg's only button; after it is gone, a new egg
      : main("New egg", "again", undefined, tight ? { font: 13, padding: { horizontal: 12 }, ...o } : { icon: "egg", ...o });
    if (f === "small") { const top = h + 4 - d - 8;
      return VStack({ ...root, spacing: 8 }, VStack({ spacing: 4, height: top, maxWidth: "infinity" }, t(word, 20, "bold", { ...LEFT, height: 24, minScale: 0.7, contentTransition: "interpolate" }), pet(ctx, top - 28)),
        stop ? egg({ height: d, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, true)
          : HStack({ spacing: 8, height: d, margin: { horizontal: -4, bottom: -4 } }, main("Feed", "feed", undefined, { height: d, padding: { horizontal: 12 }, maxWidth: "infinity" }),
            poops(ctx) ? keys[2] : keys[1])); }   // small: Feed, and beside it what Pofu needs now: Clean when there is a mess, else Play
    if (f === "medium") { const pd = 96, bw = w - pd - 16 - d - 16 - 74;
      return HStack({ ...root, spacing: 16 }, pet(ctx, pd),
        VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, t(fresh(ctx) && !dead ? s.say : egg0 ? "Egg" : SHORT[mood][0].toUpperCase() + SHORT[mood].slice(1), 28, "bold", { minScale: 0.7, contentTransition: "interpolate" }),
          second(stop ? sub : kindOf(s)[0] + " · day " + (ageOf(ctx) + 1), 15), Spacer({ minLength: 0 }),
          stop ? egg({ height: d, maxWidth: "infinity" }, true) : meters(ctx, bw)),
        VStack({ spacing: (h + 8 - 3 * d) / 2, width: d, margin: { vertical: -4, trailing: -4 }, hidden: stop }, keys)); }
    // large, extraLarge, extraWide
    const wide = f === "extraWide", xl = f === "extraLarge", cw = wide ? (w - 32) / 2 : w, top = 120;
    const hero = HStack({ spacing: 16, height: top, maxWidth: "infinity" }, pet(ctx, top),
      VStack({ align: "leading", spacing: 6, ...LEFT }, t(word, 20, "bold", { contentTransition: "interpolate" }), second(sub, 15), Spacer({ minLength: 0 }), stop ? null : meters(ctx, cw - top - 16 - 74)));
    const buttons = HStack({ spacing: 8, height: 40, margin: { horizontal: -4 } }, stop ? egg({ maxWidth: "infinity" })
      : [main("Feed", "feed", undefined, { icon: "bowl-food", maxWidth: "infinity" }), quiet("Play", "play", undefined, { height: 40 }), quiet("Clean", "clean", undefined, { height: 40 })]);
    const edge = wide ? { cornerRadius: "concentric" } : { margin: { horizontal: -4 } };
    const hm = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
    const cell = (a, b) => VStack({ align: "leading", spacing: 6, ...LEFT }, second(a, 13), t(b, 15, "semibold"));
    const hungryAt = (s.food.at || ctx.now) + (s.food.v - 40) / 100 * FOOD_H * H, meals = s.log.filter(e => e.k === "feed" && dayOf(e.at, ctx.timeZone) === dayOf(ctx.now, ctx.timeZone)).length;
    const now = box({ height: 70, maxWidth: "infinity", ...edge }, HStack({ spacing: 8 }, cell("Meals today", String(meals)), cell("Hungry at", stop ? "–" : hungryAt <= ctx.now ? "Now" : hm(hungryAt)), cell("Pofus met", (s.met || [0]).length + "/9")));
    const today = dayOf(ctx.now, ctx.timeZone), strip = box({ height: 70, maxWidth: "infinity", ...edge }, second("Care, last 14 days", 13),
      Dots({ data: Array.from({ length: 14 }, (_, i) => Math.min(1, (s.days[today - 13 + i] || 0) / 4)), columns: 14, gap: 0.3, color: "accent", today: 13, maxWidth: "infinity", height: 18, label: "Care over the last 14 days" }));
    const listRoom = (wide ? h + 4 - 2 * (70 + 16) : h + 4 - top - 16 - 40 - 16 - (xl ? 2 * (70 + 16) : 0)) - 32, n = Math.max(1, Math.min(Math.floor(listRoom / 36), Math.max(3, s.log.length))), rh = listRoom / n - 2;
    const row = e => HStack({ spacing: 12, height: rh, maxWidth: "infinity" }, Icon(LOG[e.k][1], { font: 17, color: "accent" }), t(LOG[e.k][0], 15, "semibold", LEFT), second(clock(ctx, e.at), 15, { fixedSize: true }));
    const diary = List({ id: "diary", spacing: 2 }, Header({ height: 24 }, t("Diary", 17, "semibold", { ...LEFT, minScale: 0.8 })), s.log.map(row));
    if (wide) return HStack({ ...root, spacing: 32, padding: { horizontal: 4, top: 4 } },
      VStack({ spacing: 16, width: cw, maxHeight: "infinity" }, hero, Spacer({ minLength: 0 }), buttons),
      VStack({ spacing: 16, width: cw, maxHeight: "infinity" }, strip, now, diary));
    return VStack({ ...root, spacing: 16, padding: { horizontal: 4, top: 4 } }, hero, xl ? now : null, xl ? strip : null, buttons, diary);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.round(food(ctx)), min: 0, max: 100, valueLabel: String(Math.round(food(ctx))), label: "Food", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(moodOf(ctx) === "egg" ? "Egg" : kindOf(ctx.state)[0], { font: 15, weight: "semibold" }), Text((moodOf(ctx) === "egg" ? "hatches tomorrow" : SHORT[moodOf(ctx)]) + " · food " + Math.round(food(ctx)) + "%", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: Math.round(food(ctx)), total: 100 })),
    inline: ctx => Text(titleOf(ctx) + " · " + Math.round(food(ctx)) + "%"),
  },
  control: ctx => { const last = (ctx.state.log || []).find(e => e.k === "feed");
    return { title: "Feed", value: last ? "Ate " + formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", timeZone: ctx.timeZone }).format(new Date(last.at)) : "Not fed yet", icon: "paw-print", action: "feed" }; },
};
