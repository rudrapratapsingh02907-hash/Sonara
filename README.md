# SONARA — Feel every frequency.

Clean, ad-free, offline-ready **Android App & Progressive Web App** with a deep purple smoky translucent glass design.

[![Download Android APK](https://img.shields.io/badge/Download-SONARA%20APK%20(v1.1.0%20•%205.5%20MB)-a855f7?style=for-the-badge&logo=android&logoColor=white)](https://github.com/rudrapratapsingh02907-hash/Sonara/raw/main/releases/SONARA-v1.1.0.apk)

## Direct Android Download (No Browser Required!)
1. [**Tap here to download `SONARA-v1.1.0.apk` (5.5 MB)**](https://github.com/rudrapratapsingh02907-hash/Sonara/raw/main/releases/SONARA-v1.1.0.apk) *(also linked on [**Releases → v1.1.0**](https://github.com/rudrapratapsingh02907-hash/Sonara/releases/tag/v1.1.0))*.
2. Tap the downloaded APK on your Android phone to install (allow *"Install unknown apps"* if prompted).
3. **SONARA** launches as a **standalone native Android app** — no Chrome URL bar, custom glossy icon, dark purple splash, and 100% offline startup!

## Full Songs vs 30s Previews (Honest Note)
- **Full-Length Songs (Play completely):**
  - **Live Open Streams (Audius):** Search & Home Discovery prioritize **full-length (2–5 min)** open streams from independent artists (with multi-host failover).
  - **Local Audio Files:** Tap **Add MP3** (Library / Search) to import full MP3/M4A/WAV/OGG/FLAC tracks from your phone storage (persisted privately in IndexedDB).
  - **Built-in SONARA Tracks:** Full-length instant offline tracks powered by the Web Audio synth engine (`0 KB` download, works offline).
- **Commercial Label Tracks (30s Previews):**
  - Public APIs (like Apple iTunes Search API) legally cap copyrighted commercial label tracks (Arijit Singh, Taylor Swift, etc.) at 30-second previews without a paid licensed subscription. Search defaults to **Full Songs Only** so previews stay out of your way unless you tap **+ 30s Label Previews**.

## Key Features
- **Deep Purple-Dark & Light Themes** with mockup-matched smoky translucent glass finish & dynamic song-based accent transitions.
- **All Screens:** Splash, Home, Search (Full Songs Only filter + Mood/Genre browse), Library, Playlist / Regular Mix Detail, Full Player (synced lyrics & tab-aware visualizer), Queue (reorder/remove/save), and Settings.
- **User-Editable Profile:** Defaults to `Listener`; friendly first-launch prompt + tap-to-edit name/avatar anytime.
- **Taste-Based Your Regular Mix:** Auto-updates from plays, skips, completion ratio, likes, and moods/genres with **Refresh Mix** & **Save to Library**.
- **Spotify / Apple Music Importer:** Copy-paste tracklist importer prioritizing full-length Audius matches first.
- **Update-Ready Architecture:** `v1.1.0`, modular feature flags, `ErrorBoundary` isolation, and schema migration pipeline (`v0 → v3`).

## Local Development & Android Build
```bash
npm install
npm run dev       # Web dev server
npm run build     # Build dist/
npx cap sync android

# Build signed release APK (requires JDK 21 + Android SDK)
cd android
SONARA_KEYSTORE=/path/to/release.jks \
SONARA_KEYSTORE_PASS=... \
SONARA_KEY_ALIAS=... \
SONARA_KEY_PASS=... \
./gradlew assembleRelease
```

## Web Deploy (Optional PWA)
- **Vercel / Netlify / Cloudflare Pages:** Configs included (`vercel.json`, `netlify.toml`, `public/_headers`) → Build `npm run build`, Output `dist`.
