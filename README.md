# SONARA — Feel every frequency.

Clean, ad-free, **audio-only** music streaming & local library app (**Android APK & PWA**) with a deep purple smoky translucent glass design. Built on a **\$0 / zero-budget, local-first architecture**.

[![Download Android APK](https://img.shields.io/badge/Download-SONARA%20APK%20(v1.2.0%20•%205.5%20MB)-a855f7?style=for-the-badge&logo=android&logoColor=white)](https://github.com/rudrapratapsingh02907-hash/Sonara/raw/main/releases/SONARA-v1.2.0.apk)

## Direct Android Download
1. [**Tap here to download `SONARA-v1.2.0.apk`**](https://github.com/rudrapratapsingh02907-hash/Sonara/raw/main/releases/SONARA-v1.2.0.apk) *(also listed on [**Releases → v1.2.0**](https://github.com/rudrapratapsingh02907-hash/Sonara/releases/tag/v1.2.0))*.
2. Install on your Android phone (allow *"Install unknown apps"* if prompted).
3. Launches as a **standalone audio-only Android app** — no browser bar, custom glossy icon, deep purple splash, and offline startup!

## Pure Audio-Only & Zero-Budget Design
- **No video players, no YouTube embeds, no audio extraction/downloading.**
- **Honest Track Availability:** Unmatched or broken tracks are clearly labeled **`Unavailable`** (`metadata-only` / missing file / blocked stream) rather than silently substituting fake playback. Users can attach their own authorized local MP3/M4A/WAV/FLAC file directly from track options (`•••`).
- **Authorized Audio Sources (\$0, no billing required):**
  - **Built-in Offline Tracks:** Instant full-length Web Audio synthesis (`0 KB` download, offline).
  - **Local Audio Imports:** Personal MP3/M4A/WAV/OGG/FLAC files stored privately in **IndexedDB v2**.
  - **Independent Artist Uploads (Local Prototype):** Multi-step upload wizard with ownership attestation, mandatory unchecked-by-default licensing consent, Web Crypto `SHA-256` fingerprint, downloadable JSON consent receipt, and local review queue (`pending_review` → `approved_local` → `Full • Licensed`).
  - **Open Full-Length Streams (Audius):** Free, no-key open streams with multi-host failover.
  - **Commercial 30s Previews (Opt-In):** Free Apple iTunes Search API previews kept hidden behind `+ 30s Previews`.
- **All Screens Preserved & Enhanced:** Splash, Home, Search, Library, dedicated **Playlists**, Playlist Detail, **Now Playing** (album art, controls, synced lyrics, visualizer, enhanced `MediaSession` lockscreen scrubbing), Queue (reorder/remove/save), and Settings (`v1.2.0`, `Schema v4`, feature flags, JSON backup/restore, Dark/Light themes, English/Hinglish).
- **Backend-Ready Contracts:** Clean repository & provider interfaces in `src/repositories/` backed by local IndexedDB today so future licensed audio providers or a backend can be plugged in without rewriting UI screens.

## Local Development & Android Build
```bash
npm install
npm run dev       # Web dev server
npm run build     # Build dist/
npm run lint      # Check lint (0 errors)
npx cap sync android
```
