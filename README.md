# Wishlist Berdua 💌

Shared wishlist for two — save TikTok / Instagram Reels / Google Maps links, turn them into coffee dates, glamping trips, and surprises, and save up together with **Patungan**.

Built from the Google Stitch export in [`stitch-export/`](stitch-export/) (design system: [`docs/duaan_design_system.md`](docs/duaan_design_system.md)) as an offline-capable single-page app in [`www/`](www/), wrapped with **Capacitor** (`com.wishlist.berdua`) into an Android app.

> **Version note:** Capacitor is pinned to **6.2.1** in `package.json`. Every Capacitor 7.x release builds its Android library with Java 21 (`sourceCompatibility VERSION_21`), which fails on the JDK 17 toolchain used by CI (`invalid source release: 21`, verified). 6.2.1 is the last Java-17 line and its bridge/plugin APIs used here (`BridgeActivity.registerPlugin`, `Plugin`, `notifyListeners`, …) are identical. To move to Capacitor 7/8 later, switch CI to JDK 21 in the same commit.

## ✨ Features

| Flow | Where | How it works |
|---|---|---|
| **Shared feed (home)** | `www/index.html` `#screen-home` | Pinterest-style masonry of the Stitch cards, category chips (All / Kuliner & Cafe / Liburan / Barang Impian / Kado), favourite hearts — all live |
| **Add / edit from shared link** | `#screen-add` | Paste *any* shared text → auto-detects platform, title, category, location & price hint (`www/parser.js`, unit-tested), then save or edit anything |
| **Smart video** | detail screen | Direct `.mp4` links play in a native HTML5 `<video>` player; TikTok/Instagram pages get an embed preview (when an ID is available) + “Buka di TikTok/Instagram” |
| **Google Maps** | detail screen | “Buka di Google Maps” opens `geo:0,0?q=…` in the Maps app on Android, with the universal web URL as fallback |
| **Surprise Mode** | add/edit + detail | Marking an item *Surprise* hides its purchase status from its creator. The partner can still “Mark as Bought”, the creator only sees a 🔒 surprise notice. Try it: switch user (tab **Kita**) between Tania/Dinda and open *Jellycat Bashful Bunny* |
| **Split Goal / Patungan** | `#screen-patungan` | Progress %, per-person contributions, history, and **+ Catat Tabungan** — every contribution updates the ring/bar for both users |
| **LDR Pairing** | Invite / QR Pair modal | QR code (generated offline), copyable **6-digit pairing code**, **Magic Invite Link** (`?room=849215&code=849215` auto-joins), Web Share API, manual code join, **live camera scan** and **gallery QR scan** (BarcodeDetector + vendored jsQR) |
| **Couple Space** | `#screen-kita` | Connected-days counter, wishlist stats, special-date countdowns, dark mode, notifications & widget toggles (widget preview is live), “view as partner” switch |
| **Share into the app (Android)** | `ShareIntentPlugin.java` | TikTok / Instagram / Google Maps → **Share → Wishlist Berdua** (`ACTION_SEND`, `text/plain`) opens *Tambah dari Link* pre-filled and parsed |

Dark mode uses the dark palette from the Stitch dark-mode screens and follows your OS preference on first run.

## 🗂 Structure

```
www/
  index.html          SPA shell: home · add · detail · patungan · kita + modals
  style.css           Duaan design tokens (light/dark), scrapbook cards, bottom nav
  app.js              App engine: CRUD, Surprise logic, Patungan, pairing/QR, share intake
  parser.js           WBParser — TikTok/IG/Maps/.mp4 detection (tested in tests/)
  firebase-config.js  WBCloud — Firestore realtime sync (offline-local fallback)
  images.js           Image URLs lifted verbatim from the Stitch export
  vendor/             qrcode-generator + jsQR (vendored so QR works offline in the APK)
android/              Capacitor Android platform (appId com.wishlist.berdua)
  app/src/main/java/com/wishlist/berdua/
    MainActivity.java       registers ShareIntentPlugin
    ShareIntentPlugin.java  ACTION_SEND receiver -> JS
  app/src/main/AndroidManifest.xml   ACTION_SEND text/plain intent-filter
.github/workflows/build-apk.yml      Node 20 + JDK 17 -> app-debug.apk artifact
firestore.rules       Cloud Firestore rules for rooms/{code}/items
tests/parser.test.js  node:test suite for WBParser
stitch-export/        Original Google Stitch screens (light + dark) + design system
```

## ▶️ Run the web version

```bash
npm install
npm test            # parser unit tests
npm start           # serves www/ on http://0.0.0.0:5173
```

Open the preview and try: tap a card → play/open Maps → “Mark as Bought”; press **＋** → *Contoh TikTok* / *Contoh .mp4* / *Contoh Maps* → **Simpan**; tab **Patungan** → **+ Catat Tabungan**; **Invite / QR Pair** → copy the 6-digit code, share the magic link, or scan a QR from camera/gallery.

Data persists in `localStorage`. In **Kita → Reset data contoh** you can restore the Stitch seed data.

### Smart link parser (`www/parser.js`)

`WBParser.parseSharedLink(text)` understands real share text, not just clean URLs:

- `vt.tiktok.com/…`, `instagram.com/reel/…`, `google.com/maps/place/…`, `maps.app.goo.gl/…`, Shopee, YouTube, plain web, and bare text
- direct files (`… .mp4/.webm/.mov/.m3u8`) → `type: "video"` with `directVideoUrl` for the HTML5 player
- TikTok/IG/YouTube page links → `type: "video-page"` with an `embedUrl` when a video ID is present
- Maps links → place name/coords → `WBParser.mapsUrls()` gives `{ geo: "geo:0,0?q=…", web: "https://www.google.com/maps/search/?api=1&query=…" }`; `WBParser.openMaps()` prefers `geo:` on Android, web elsewhere
- Indonesian price parsing: `parseIDR("Rp 185.000")`, `parseIDR("185rb")`, `parseIDR("1,5jt")`, and `formatIDR()` → `Rp 3.600.000`

## 🔥 Firebase realtime sync (two phones, one room)

The app works fully offline/local until you connect it — then both paired phones share `rooms/{roomCode}/items` live via `onSnapshot`.

1. [Firebase Console](https://console.firebase.google.com) → create project → **Build → Firestore Database** (production mode) and **Authentication → Sign-in method → Anonymous** (enabled).
2. Project settings → **Add app → Web** → copy the config into [`www/firebase-config.js`](www/firebase-config.js) and set `WB_FIREBASE.enabled = true`.
3. Publish the rules: Firestore → Rules → paste [`firestore.rules`](firestore.rules) → Publish. (Default rules require anonymous auth — the app signs in anonymously. A 6-digit code is a *soft* password: keep it private and re-pair for a new code if it leaks. A stricter per-user variant is commented at the bottom of the rules file.)
4. Rebuild/reinstall the app on both phones, pair with the same 6-digit code (Invite modal), and edits, Surprise toggles, “Sudah Dibeli”, comments and tabungan sync in real time.

> The debug APK shipped by CI runs in local mode until step 2 is done — JS config is bundled into `www/`, so commit the filled config (web `apiKey` is a project identifier, not a secret) and rebuild.

## 🤖 Android APK

### Automatic (GitHub Actions)
Every push runs [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml): Node 20 → `npm ci` → Java 17 → Android SDK → `npx cap sync android` → `./gradlew assembleDebug` → uploads **`app-debug.apk`** as a workflow artifact (Repo → *Actions* → latest run → *Artifacts*). Download, install on the phone (allow installs from browser/files), done.

### Manual
```bash
npm ci
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

### Share intent
`AndroidManifest.xml` registers `ACTION_SEND` + `text/plain` on the launcher activity. `ShareIntentPlugin` (registered in `MainActivity`) stores `EXTRA_TEXT`, then delivers it to the WebView two ways — `getSharedText()` polling on boot/resume and a retained `shareIntentReceived` event — and `app.js` dedupes them and opens *Tambah dari Link* with the text parsed. From the browser preview you can simulate it with `?shared=<url-encoded text>` or `?room=&lt;6-digit&gt;`.

## 🎨 Design provenance

Screens, copy (“Bucket List Berdua”, “Patungan 60%”, “Buka di Google Maps”, …), avatars and photos come from the Stitch export kept in [`stitch-export/`](stitch-export/): home dashboard, add-via-link, item detail (video/maps), Patungan tracker, Couple Space, and the Invite/QR modal — light and dark variants. Tokens (Crimson Pro + PT Sans, terracotta `#A4483B`, sage `#3D6F4D`, aurora blush/peach, dashed scrapbook cards) follow [`docs/duaan_design_system.md`](docs/duaan_design_system.md), reimplemented in vanilla CSS so the APK needs no CDN at runtime for layout/logic (Google Fonts & photos load when online, with graceful fallbacks offline).
