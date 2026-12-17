<div align="center">

# Pofu

### A pocket pet that lives on your iPhone Home Screen. No app to open. Just the widget.

**Feed it. Play with it. Clean up after it. Forget it for a day and it's gone.**

<img src="docs/pofu-promo.gif" width="300" alt="Pofu promo: Claude builds a Home Screen widget, an egg hatches into Zofu, it grows three antennae, gets hungry and gets fed">

**▶ [Watch the 24-second video, with sound (MP4, 1080×1920)](docs/pofu-promo.mp4)** · [captions (SRT)](docs/pofu-promo.srt)

[Türkçe](#türkçe) · [How it plays](#how-it-plays) · [Get your own](#get-your-own) · [Add a 10th Pofu](#add-a-10th-pofu)

</div>

---

Remember those 90s keychain pets? You'd check them under your desk at school, panic when they got hungry, and cry when they ran away.

**Pofu brings that feeling back as a modern iOS widget.** You never open an app. The whole game happens on your Home Screen. Tap **Feed** on the widget, see the face change, done. Your pet gets hungry, bored and messy over time, even while your phone sits in your pocket.

It's built on **Claude's Home Screen widgets**, which launched on December 14, 2026. You describe a widget and Claude builds it. We asked for a pet.

<div align="center">

<img src="docs/pofular.png" width="560" alt="9 Pofu characters: Pofu, Mofu, Lofu, Tofu, Bofu, Zofu, Kofu, Nofu, Rofu">

*9 characters to meet. Every egg hatches one you haven't met yet. Can you collect all 9?*

</div>

## Egg → Baby → Teen → Adult

Every Pofu starts as an **egg in its own color**. Day one you can only **warm** it (a warm egg hatches a happier baby). At midnight it hatches, and what grows on its head grows with it: one antenna becomes two, then three longer ones. Tiny ears turn into big bunny ears. A single leaf becomes a sprout with a flower.

| Egg · day 1 | Baby · days 2–3 | Teen · days 4–7 | Adult · day 8+ |
|:-:|:-:|:-:|:-:|

<img src="docs/evrim.png" width="620" alt="All 9 Pofus at 4 life stages: egg, baby, teen, adult">

## It has moods. It has needs. It judges you.

<img src="docs/duygular.png" alt="Moods: hungry, bored, dirty, asleep, dark mode">

| Mood | What happened | Fix |
|---|---|---|
| 🍚 **Hungry** | Belly empties in ~12 hours | **Feed** |
| 🌧️ **Bored** | Joy drains in ~16 hours | **Play** |
| 🧹 **Dirty** | A little mess every 4 hours | **Clean** |
| 🌙 **Asleep** | 23:00 – 07:00, like you should be | Let it sleep |
| ❤️ **Happy** | Fed, played with, clean | Keep it up |

Leave it hungry for a whole day and Pofu **leaves**. All you get is an empty nest and a **New egg** button.

## How it plays

- **Grows up.** Egg, Baby, Teen, then Adult. It gets bigger and its head detail grows at every stage.
- **Moves.** Every tap makes Pofu hop and tilt, then spring back. Hatching pops it in with a scale animation and the mood bubble bounces. These are real WidgetKit transitions, not a video.
- **9 characters.** Each one has its own color and silhouette: bunny ears, a leaf sprout, horns, an antenna, cat ears, a hair tuft…
- **Lives between taps.** The widget plans its next mood changes in advance, so Pofu gets hungry on its own while Claude is closed.
- **Every size is a different view:**
  - **Small:** Pofu and a Feed button. The second button is whatever it needs right now (Clean or Play).
  - **Medium:** mood, three meters and all three actions.
  - **Large:** a diary of everything you did.
  - **Extra large:** a 14-day care streak, the time it gets hungry next, and how many Pofus you've collected.
- **Lock Screen and Control Center:** you can see if Pofu is hungry before you even unlock your phone. One tap feeds it.
- **Light and dark mode**, rounded type, flat color. No ads, no tracking, no network calls.

<img src="docs/orta.png" width="420" alt="Medium widget">
<img src="docs/boyutlar.png" width="560" alt="Large widget in light and dark mode">

## Get your own

Pofu is a **Claude widget**. Widgets in the Claude iOS app are written in a few hundred lines of JavaScript, and Claude publishes them to your Home Screen.

1. You need **iOS 26.4+**, the latest **Claude** app, and a plan that has widgets (they're in beta on Pro, Max and Ultra).
2. In Claude, attach [`widget.js`](widget.js) and [`widget.json`](widget.json), then ask: *"Make this my Home Screen widget."*
3. Add Claude's **Widgets** widget to your Home Screen and choose Pofu.

> The widget can't send notifications or play sounds (iOS widgets can't). Pofu won't buzz you. You'll just catch it looking hungry. That's honestly more stressful.

## Add a 10th Pofu

All characters live in one array in [`widget.js`](widget.js):

```js
// name, body color, top, width, height, roundness
["Mofu", "#5AA9F0", "bunny", .9, .72, .38],
```

Pick a name, a color, and one of the tops (`ears`, `bunny`, `sprout`, `horns`, `antenna`, `cat`, `tuft`, `blocks`, `spout`), or draw a new top in `topOf()` that grows over 3 stages. Then open a PR. **The best new Pofu gets merged.** Got an idea but don't code? Open an issue and describe your Pofu.

## Under the hood

- **No server, no data.** Every meter is worked out from the time of your last tap (`ctx.now`), so nothing needs to tick in the background.
- **Fits in a widget.** The meters move in steps of 10%. The widget renders those steps ahead of time (24 entries a day), which keeps it inside iOS's memory limit.
- **Hand drawn in code.** Each Pofu is built from a few shapes (rounded rectangles, circles, one face `Path`). There are no image files.
- **The video is code too.** [`video/`](video) is a [Remotion](https://www.remotion.dev) project. Every frame is a pure function of the frame number, and every Pofu in it is drawn from the same shapes as the widget. The soundtrack is synthesized in code ([`scripts/music.mjs`](video/scripts/music.mjs), 120 BPM). All the timings live in one file ([`timing.json`](video/src/timing.json)), and the cuts, taps and captions are laid on its beats. That is why the egg hatches exactly on the drop. Render it yourself with `cd video && npm install && npm run render` (Remotion's [license](https://www.remotion.dev/license) applies; it is free for individuals and small teams).
- Icons are [Phosphor Icons](https://phosphoricons.com) (MIT), drawn by the host app.

---

<a name="türkçe"></a>

## Türkçe

**Pofu, iPhone ana ekranında yaşayan bir cep hayvanı.** Uygulama açmazsın, oyunun tamamı widget'ın içinde. Beslersin, oynarsın, temizlersin. Bir gün unutursan çekip gider. Claude'un 14 Aralık 2026'da gelen ana ekran widget özelliğiyle yapıldı. [24 saniyelik sesli tanıtım videosu](docs/pofu-promo.mp4) da kodla üretildi: Remotion, koddan sentezlenen müzik ve vuruşlara oturan kesmeler (`video/` klasörü).

- **9 karakter:** Pofu, Mofu, Lofu, Tofu, Bofu, Zofu, Kofu, Nofu, Rofu. Her yeni yumurtadan henüz tanışmadığın biri çıkar.
- **Ruh hâlleri:** aç, sıkılmış, kirli, uykuda ya da mutlu. Her birinin kendi yüzü ve başının üstünde bir duygu balonu var.
- **Yumurtadan yetişkine:** İlk gün kendi renginde bir yumurtadır, sadece ısıtabilirsin. Gece yarısı çatlar, sonra sırayla bebek, genç ve yetişkin olur. Her evrede kafasındaki detay büyür: 1 anten 2'ye, sonra 3 uzun antene çıkar.
- **Hareket eder:** Her dokunuşta zıplayıp sallanır, yumurtadan çıkarken büyüyerek belirir.
- **Her boyutta başka bir görünüm:** küçük, orta, büyük ve ekstra büyük. Kilit ekranı ve Denetim Merkezi'nde de var.
- **Kurulum:** iOS 26.4 ve üstü, en yeni Claude uygulaması ve widget'ların açık olduğu bir plan (beta: Pro, Max, Ultra) gerekiyor. `widget.js` ve `widget.json` dosyalarını Claude'a ver ve "bunu ana ekran widget'ım yap" de. Widget'ın yazıları İngilizce. Türkçe istersen mesajına "yazılarını Türkçeye çevir" diye ekle.

Beğendiysen ⭐ bırak, Pofu'nun ekran görüntüsünü paylaş, yeni bir Pofu fikrini issue olarak aç.

---

<div align="center">

Made by [Osman Şakir](https://osmansakir.com) · MIT License

**If Pofu made you smile, give it a ⭐ so it doesn't run away.**

</div>
