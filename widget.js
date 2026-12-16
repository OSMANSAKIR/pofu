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
  ["Tofu", "#E9D3A8", "none", .86, .7, .16], ["Bofu", "#A07CF0", "horns", .94, .72, .34], ["Zofu", "#F4C431", "antenna", .9, .72, .38],
  ["Kofu", "#F48FB8", "cat", .92, .72, .36], ["Nofu", "#2EC4B6", "none", 1, .56, .5], ["Rofu", "#FF9A3C", "tuft", .9, .72, .38]];
const kindOf = s => KINDS[s.kind ?? 0];
const SHORT = { happy: "mutlu", fine: "iyi", hungry: "aç", dirty: "kirli", sad: "sıkıldı", sleep: "uyuyor", gone: "gitti" };
const EMOTE = { happy: "heart", hungry: "bowl-food", dirty: "broom", sad: "cloud-rain", sleep: "moon-stars" };   // the bubble over its head
const LOG = { feed: ["Yemek", "bowl-food"], play: ["Oyun", "tennis-ball"], clean: ["Temizlik", "broom"], egg: ["Yumurtadan çıktı", "egg-crack"] };
const STAGES = ["Bebek", "Genç", "Yetişkin"];

const meterOf = (m, rate, now) => Math.ceil(Math.max(0, Math.min(100, m.v - (now - (m.at || now)) / (rate * H) * 100)) / 10) * 10;   // in steps of 10, so the picture changes only at the steps that timeline draws
const stepsOf = (m, rate) => Array.from({ length: 10 }, (_, k) => (m.at || 0) + (m.v - k * 10) / 100 * rate * H + 1000);   // when the meter falls to each step
const food = ctx => meterOf(ctx.state.food, FOOD_H, ctx.now), joy = ctx => meterOf(ctx.state.joy, JOY_H, ctx.now);
const poops = ctx => Math.min(3, Math.floor((ctx.now - (ctx.state.cleanAt || ctx.now)) / POOP_H));
const clean = ctx => Math.max(0, 100 - 34 * poops(ctx));
const zeroAt = s => (s.food.at || 0) + s.food.v / 100 * FOOD_H * H;   // when the belly is empty
const gone = ctx => ctx.state.born > 0 && ctx.now > zeroAt(ctx.state) + DAY;   // a whole day hungry: Pofu leaves
const hourOf = ctx => Number(formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const ageOf = ctx => dayOf(ctx.now, ctx.timeZone) - dayOf(ctx.state.born || ctx.now, ctx.timeZone);
const stageOf = ctx => { const a = ageOf(ctx); return a < 3 ? 0 : a < 7 ? 1 : 2; };
const fresh = ctx => ctx.state.say && ctx.now - ctx.state.sayAt < 60000;
const moodOf = ctx => { if (gone(ctx)) return "gone"; const h = hourOf(ctx), f = food(ctx), j = joy(ctx), p = poops(ctx);
  if ((h >= 23 || h < 7) && !fresh(ctx)) return "sleep";
  return f < 40 ? "hungry" : p >= 2 ? "dirty" : j < 40 ? "sad" : f >= 70 && j >= 70 && p === 0 ? "happy" : "fine"; };
const hatch = ctx => { const s = ctx.state; if (s.born) return;
  const met = s.met || [], left = KINDS.map((_, i) => i).filter(i => !met.includes(i)), pool = left.length ? left : KINDS.map((_, i) => i).filter(i => i !== s.kind);
  const kind = pool[Math.floor(ctx.now / 1000) % pool.length];   // a new egg brings a Pofu you have not met yet
  Object.assign(s, { kind, met: [...met, kind].filter((k, i, a) => a.indexOf(k) === i), born: ctx.now, food: { v: 50, at: ctx.now }, joy: { v: 60, at: ctx.now }, cleanAt: ctx.now, log: [{ k: "egg", at: ctx.now }], days: {}, say: "", sayAt: 0 }); };
const note = (ctx, k, say) => { const s = ctx.state; s.say = say; s.sayAt = ctx.now; if (!k) return;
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
const topOf = (top, b, bh, c) => { const y = b - b * .08 - bh;   // y: where the head starts
  const two = (sp, node) => HStack({ spacing: sp, offset: { y } }, node(), node());
  return { ears: () => two(b * .34, () => Circle({ fill: c, width: b * .22, height: b * .22, offset: { y: -b * .1 } })),
    bunny: () => two(b * .2, () => Capsule({ fill: c, width: b * .14, height: b * .32, offset: { y: -b * .24 } })),
    cat: () => two(b * .26, () => ZStack({ offset: { y: -b * .14 } }, tri(b * .22, b * .2, c))),
    horns: () => two(b * .36, () => ZStack({ offset: { y: -b * .12 } }, tri(b * .12, b * .16, "#E3A72F"))),
    antenna: () => VStack({ spacing: 0, offset: { y: y - b * .2 } }, Circle({ fill: c, width: b * .12, height: b * .12 }), Capsule({ fill: FACE_INK, width: b * .03, height: b * .1 })),
    sprout: () => ZStack({ offset: { y: y - b * .16 } }, Ellipse({ fill: "#2E8B45", width: b * .24, height: b * .12, rotation: -25, offset: { x: b * .1, y: -b * .02 } }), Capsule({ fill: "#2E8B45", width: b * .035, height: b * .16, offset: { y: b * .04 } })),
    tuft: () => HStack({ spacing: -b * .04, offset: { y: y - b * .07 } }, Circle({ fill: c, width: b * .12, height: b * .12 }), Circle({ fill: c, width: b * .15, height: b * .15, offset: { y: -b * .04 } }), Circle({ fill: c, width: b * .12, height: b * .12 })),
    none: () => null }[top](); };
const pet = (ctx, d) => { const mood = moodOf(ctx), b = d * [.84, .92, 1][stageOf(ctx)], n = mood === "gone" ? 0 : poops(ctx), [name, c, top, kw, kh, kr] = kindOf(ctx.state), bh = b * kh;
  const drawn = mood === "gone"
    ? Ellipse({ fill: { color: INK, opacity: 0.15 }, width: b * .6, height: b * .78, label: "Boş yuva" })
    : ZStack({ align: "top", width: b, height: b, label: name + " " + SHORT[mood] }, topOf(top, b, bh, c),
      VStack({ ...FULL, frameAlign: "bottom" }, HStack({ spacing: b * .3 }, Capsule({ fill: c, width: b * .2, height: b * .14 }), Capsule({ fill: c, width: b * .2, height: b * .14 }))),
      ZStack({ width: b * kw, height: bh, offset: { y: b - b * .08 - bh } }, RoundedRectangle({ radius: b * kr, fill: c }),
        Path({ d: FACE[mood], stroke: FACE_INK, lineWidth: Math.max(2, b * .045), lineCap: "round", width: b * kw, height: bh })));
  const e = EMOTE[mood], bub = 28;
  return ZStack({ align: "bottomTrailing", width: d, height: d }, VStack({ width: d, height: d }, drawn),
    HStack({ spacing: 2, hidden: !n, label: n + " kaka" }, Array.from({ length: Math.max(1, n) }, () => poop(d * .16))),
    VStack({ ...FULL, frameAlign: "topTrailing", offset: { x: 16, y: -6 } }, Icon(e || "heart", { font: 17, style: "fill", color: "accent", width: bub, height: bub, background: { light: "#F4F4F4", dark: "#2C2C2C" }, clip: "circle", hidden: !e, label: SHORT[mood], effect: { value: mood } }))); };
const meter = (label, v, bw) => HStack({ spacing: 8, height: 16 }, second(label, 13, { width: 66, frameAlign: "leading" }),
  ZStack({ align: "leading", width: bw, height: 8, label: label + " %" + Math.round(v) }, Capsule({ fill: { color: INK, opacity: 0.15 } }), Capsule({ fill: "accent", width: Math.max(8, bw * v / 100), hidden: v <= 0 })));
const meters = (ctx, bw) => VStack({ align: "leading", spacing: 6 }, meter("Tokluk", food(ctx), bw), meter("Neşe", joy(ctx), bw), meter("Temizlik", clean(ctx), bw));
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
    return [...new Set(out)].filter(a => a > ctx.now && a < ctx.now + 2 * DAY).sort((a, b) => a - b).slice(0, 24).map(a => ({ at: a, state: {} })); },
  actions: {
    feed(ctx) { hatch(ctx); if (gone(ctx)) return; const f = food(ctx); if (f > 90) return note(ctx, null, "Tokum!"); ctx.state.food = { v: Math.min(100, f + 40), at: ctx.now }; note(ctx, "feed", "Nefis!"); },
    play(ctx) { hatch(ctx); if (gone(ctx)) return; const f = food(ctx); if (f < 10) return note(ctx, null, "Aç kaldım!");
      ctx.state.joy = { v: Math.min(100, joy(ctx) + 35), at: ctx.now }; ctx.state.food = { v: Math.max(0, f - 5), at: ctx.now }; note(ctx, "play", "Yaşasın!"); },
    clean(ctx) { hatch(ctx); if (gone(ctx)) return; if (!poops(ctx)) return note(ctx, null, "Temiz zaten"); ctx.state.cleanAt = ctx.now; note(ctx, "clean", "Pırıl!"); },
    again(ctx) { ctx.state.born = 0; hatch(ctx); },
  },
  render(ctx) { const W = ctx.width, Hh = ctx.height, f = ctx.family, s = ctx.state, mood = moodOf(ctx), dead = mood === "gone";
    const word = fresh(ctx) && !dead ? s.say : kindOf(s)[0] + " " + SHORT[mood], root = { ...base, design: "rounded" }, w = W - 40, h = Hh - 40, d = 36;
    const sub = dead ? "Yuva boş" : STAGES[stageOf(ctx)] + " · " + (ageOf(ctx) + 1) + ". gün";
    const key = (action, icon, label, isMain) => Button({ action, style: "plain", hidden: dead }, Icon(icon, { label, font: 17, width: d, height: d, clip: "circle",
      ...(isMain ? { style: "fill", color: P("#FFFFFF", "#1F1F1F"), background: INK } : { style: "bold", color: INK, border: { color: { color: INK, opacity: 0.2 }, width: 1 } }) }));
    const keys = [key("feed", "bowl-food", "Besle", true), key("play", "tennis-ball", "Oyna"), key("clean", "broom", "Temizle")];
    const egg = (o, tight) => main("Yeni yumurta", "again", undefined, tight ? { font: 13, padding: { horizontal: 12 }, ...o } : { icon: "egg", ...o });
    if (f === "small") { const top = h + 4 - d - 8;
      return VStack({ ...root, spacing: 8 }, VStack({ spacing: 4, height: top, maxWidth: "infinity" }, t(word, 20, "bold", { ...LEFT, height: 24, minScale: 0.7, contentTransition: "interpolate" }), pet(ctx, top - 28)),
        dead ? egg({ height: d, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, true)
          : HStack({ spacing: 8, height: d, margin: { horizontal: -4, bottom: -4 } }, main("Besle", "feed", undefined, { height: d, padding: { horizontal: 12 }, maxWidth: "infinity" }),
            poops(ctx) ? keys[2] : keys[1])); }   // small: Feed, and beside it what Pofu needs now: Clean when there is a mess, else Play
    if (f === "medium") { const pd = 96, bw = w - pd - 16 - d - 16 - 74;
      return HStack({ ...root, spacing: 16 }, pet(ctx, pd),
        VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, t(fresh(ctx) && !dead ? s.say : SHORT[mood][0].toLocaleUpperCase("tr") + SHORT[mood].slice(1), 28, "bold", { minScale: 0.7, contentTransition: "interpolate" }),
          second(dead ? sub : kindOf(s)[0] + " · " + (ageOf(ctx) + 1) + ". gün", 15), Spacer({ minLength: 0 }),
          dead ? egg({ height: d, maxWidth: "infinity" }, true) : meters(ctx, bw)),
        VStack({ spacing: (h + 8 - 3 * d) / 2, width: d, margin: { vertical: -4, trailing: -4 }, hidden: dead }, keys)); }
    // large, extraLarge, extraWide
    const wide = f === "extraWide", xl = f === "extraLarge", cw = wide ? (w - 32) / 2 : w, top = 120;
    const hero = HStack({ spacing: 16, height: top, maxWidth: "infinity" }, pet(ctx, top),
      VStack({ align: "leading", spacing: 6, ...LEFT }, t(word, 20, "bold", { contentTransition: "interpolate" }), second(sub, 15), Spacer({ minLength: 0 }), dead ? null : meters(ctx, cw - top - 16 - 74)));
    const buttons = HStack({ spacing: 8, height: 40, margin: { horizontal: -4 } }, dead ? egg({ maxWidth: "infinity" })
      : [main("Besle", "feed", undefined, { icon: "bowl-food", maxWidth: "infinity" }), quiet("Oyna", "play", undefined, { height: 40 }), quiet("Temizle", "clean", undefined, { height: 40 })]);
    const edge = wide ? { cornerRadius: "concentric" } : { margin: { horizontal: -4 } };
    const hm = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
    const cell = (a, b) => VStack({ align: "leading", spacing: 6, ...LEFT }, second(a, 13), t(b, 15, "semibold"));
    const hungryAt = (s.food.at || ctx.now) + (s.food.v - 40) / 100 * FOOD_H * H, meals = s.log.filter(e => e.k === "feed" && dayOf(e.at, ctx.timeZone) === dayOf(ctx.now, ctx.timeZone)).length;
    const now = box({ height: 70, maxWidth: "infinity", ...edge }, HStack({ spacing: 8 }, cell("Öğün", String(meals)), cell("Acıkır", dead ? "–" : hungryAt <= ctx.now ? "Şimdi" : hm(hungryAt)), cell("Pofular", (s.met || [0]).length + "/9")));
    const today = dayOf(ctx.now, ctx.timeZone), strip = box({ height: 70, maxWidth: "infinity", ...edge }, second("Son 14 gün bakım", 13),
      Dots({ data: Array.from({ length: 14 }, (_, i) => Math.min(1, (s.days[today - 13 + i] || 0) / 4)), columns: 14, gap: 0.3, color: "accent", today: 13, maxWidth: "infinity", height: 18, label: "Son 14 günün bakımı" }));
    const listRoom = (wide ? h + 4 - 2 * (70 + 16) : h + 4 - top - 16 - 40 - 16 - (xl ? 2 * (70 + 16) : 0)) - 32, n = Math.max(1, Math.min(Math.floor(listRoom / 36), Math.max(3, s.log.length))), rh = listRoom / n - 2;
    const row = e => HStack({ spacing: 12, height: rh, maxWidth: "infinity" }, Icon(LOG[e.k][1], { font: 17, color: "accent" }), t(LOG[e.k][0], 15, "semibold", LEFT), second(clock(ctx, e.at), 15, { fixedSize: true }));
    const diary = List({ id: "diary", spacing: 2 }, Header({ height: 24 }, t("Günlük", 17, "semibold", { ...LEFT, minScale: 0.8 })), s.log.map(row));
    if (wide) return HStack({ ...root, spacing: 32, padding: { horizontal: 4, top: 4 } },
      VStack({ spacing: 16, width: cw, maxHeight: "infinity" }, hero, Spacer({ minLength: 0 }), buttons),
      VStack({ spacing: 16, width: cw, maxHeight: "infinity" }, strip, now, diary));
    return VStack({ ...root, spacing: 16, padding: { horizontal: 4, top: 4 } }, hero, xl ? now : null, xl ? strip : null, buttons, diary);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.round(food(ctx)), min: 0, max: 100, valueLabel: String(Math.round(food(ctx))), label: "Tok", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(kindOf(ctx.state)[0], { font: 15, weight: "semibold" }), Text(SHORT[moodOf(ctx)] + " · tokluk %" + Math.round(food(ctx)), { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: Math.round(food(ctx)), total: 100 })),
    inline: ctx => Text(kindOf(ctx.state)[0] + " " + SHORT[moodOf(ctx)] + " · %" + Math.round(food(ctx))),
  },
  control: ctx => { const last = (ctx.state.log || []).find(e => e.k === "feed");
    return { title: "Besle", value: last ? "Yedi " + formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", timeZone: ctx.timeZone }).format(new Date(last.at)) : "Henüz yemedi", icon: "paw-print", action: "feed" }; },
};
