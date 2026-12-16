<div align="center">

# Pofu

### A pocket pet that lives on your iPhone Home Screen. No app to open. Just the widget.

**Feed it. Play with it. Clean up after it. Forget it for a day and it's gone.**

<img src="docs/pofular.png" width="560" alt="9 Pofu characters: Pofu, Mofu, Lofu, Tofu, Bofu, Zofu, Kofu, Nofu, Rofu">

*9 characters to meet. Every egg hatches one you haven't met yet. Can you collect all 9?*

[Türkçe](#türkçe) · [How it plays](#how-it-plays) · [Get your own](#get-your-own) · [Add a 10th Pofu](#add-a-10th-pofu)

</div>

---

Remember those 90s keychain pets? You'd check them under your desk at school, panic when they got hungry, and cry when they ran away.

**Pofu brings that feeling back as a modern iOS widget.** You never open an app. The whole game happens on your Home Screen. Tap **Feed** on the widget, see the face change, done. Your pet gets hungry, bored and messy over time, even while your phone sits in your pocket.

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

- **Grows up.** Baby (days 1–3), then Teen (days 4–7), then Adult. It gets bigger as it grows.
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

1. You need **iOS 26.4+** and the latest **Claude** app.
2. In Claude, attach [`widget.js`](widget.js) and [`widget.json`](widget.json), then ask: *"Make this my Home Screen widget."*
3. Add Claude's **Widgets** widget to your Home Screen and choose Pofu.

> The widget can't send notifications or play sounds (iOS widgets can't). Pofu won't buzz you. You'll just catch it looking hungry. That's honestly more stressful.

## Add a 10th Pofu

All characters live in one array in [`widget.js`](widget.js):

```js
// name, body color, top, width, height, roundness
["Mofu", "#5AA9F0", "bunny", .9, .72, .38],
```

Pick a name, a color, and one of the tops (`ears`, `bunny`, `sprout`, `horns`, `antenna`, `cat`, `tuft`, `none`), then open a PR. **The best new Pofu gets merged.** Got an idea but don't code? Open an issue and describe your Pofu.

## Under the hood

- **No server, no data.** Every meter is worked out from the time of your last tap (`ctx.now`), so nothing needs to tick in the background.
- **Fits in a widget.** The meters move in steps of 10%. The widget renders those steps ahead of time (24 entries a day), which keeps it inside iOS's memory limit.
- **Hand drawn in code.** Each Pofu is built from a few shapes (rounded rectangles, circles, one face `Path`). There are no image files.
- Icons are [Phosphor Icons](https://phosphoricons.com) (MIT), drawn by the host app.

---

<a name="türkçe"></a>

## Türkçe

**Pofu, iPhone ana ekranında yaşayan bir cep hayvanı.** Uygulama açmazsın, oyunun tamamı widget'ın içinde. Beslersin, oynarsın, temizlersin. Bir gün unutursan çekip gider.

- **9 karakter:** Pofu, Mofu, Lofu, Tofu, Bofu, Zofu, Kofu, Nofu, Rofu. Her yeni yumurtadan henüz tanışmadığın biri çıkar.
- **Ruh hâlleri:** aç, sıkılmış, kirli, uykuda ya da mutlu. Her birinin kendi yüzü ve başının üstünde bir duygu balonu var.
- **Büyür:** bebek, genç, yetişkin.
- **Her boyutta başka bir görünüm:** küçük, orta, büyük ve ekstra büyük. Kilit ekranı ve Denetim Merkezi'nde de var.
- **Kurulum:** iOS 26.4 ve üstü ile en yeni Claude uygulaması gerekiyor. `widget.js` ve `widget.json` dosyalarını Claude'a ver ve "bunu ana ekran widget'ım yap" de.

Beğendiysen ⭐ bırak, Pofu'nun ekran görüntüsünü paylaş, yeni bir Pofu fikrini issue olarak aç.

---

<div align="center">

Made by [Osman Şakir](https://osmansakir.com) · MIT License

**If Pofu made you smile, give it a ⭐ so it doesn't run away.**

</div>
