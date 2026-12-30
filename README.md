# Wihtlis / L Chat

## L Chat (Capacitor Android)

Aplikasi panggilan suara & video peer-to-peer (WebRTC via PeerJS) yang dikemas jadi APK Android dengan Capacitor.

- Sumber web: `www/index.html` (jangan diubah desain/logikanya)
- Project Android native: `android/`
- App ID: `com.lchat.app` — nama app: **L Chat**

### Build APK otomatis

Workflow GitHub Actions `.github/workflows/build.yml` jalan di setiap push:

1. Node 24 + Java 21 (Temurin)
2. `npm ci` → `npx cap sync android` → `./gradlew assembleDebug`
3. APK di-upload sebagai artifact **L-Chat-debug-APK**

Cara unduh: tab **Actions → Build APK → pilih run terbaru → Artifacts → L-Chat-debug-APK**
(isi ZIP-nya `app-debug.apk`, siap di-install di Android).

### Build manual

```bash
npm install        # butuh Node >= 24 (syarat Capacitor CLI 9)
npx cap sync android
cd android && ./gradlew assembleDebug
# hasil: android/app/build/outputs/apk/debug/app-debug.apk
```
