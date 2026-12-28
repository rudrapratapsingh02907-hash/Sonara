# SONARA — Feel every frequency.

Clean, ad-free, offline-ready music Progressive Web App (PWA) built with React, TypeScript, Vite, and Vanilla CSS.

## Key Features
- **Deep Purple-Dark & Light Themes** with smooth dynamic song-based accent transitions.
- **All Screens**: Splash, Home, Search, Library, Playlist / Regular Mix Detail, Full Player (synced lyrics & tab-aware visualizer), Queue (reorder/remove/save), and Settings.
- **Multi-Source Audio Engine**:
  - Built-in instant offline Web Audio synth engine (0 KB audio assets, 100% offline).
  - Open CORS-friendly catalog search (iTunes Previews & Audius Open Streams).
  - Local MP3/M4A/WAV/OGG/FLAC device file picker persisted in IndexedDB.
  - Spotify / Apple Music copy-paste tracklist importer with auto-matching fallback.
  - Clean fallback cards when any external stream is DRM-protected, blocked, or offline.
- **Taste-Based Your Regular Mix**: Tracks plays, skips, completion ratio, likes, and moods/genres locally with Refresh Mix and Save to Library controls.
- **Update-Ready Architecture**: `v1.0.0` version badge, modular feature flags, `ErrorBoundary` isolation, and schema migration pipeline (`v0 → v2`).

## Local Development
```bash
npm install
npm run dev
npm run build
npm run preview
```

## Deploy & PWABuilder APK Wrapping
- **Vercel**: Connect repo (`vercel.json` included) → Build command `npm run build`, Output `dist`.
- **Netlify**: Connect repo (`netlify.toml` included) → Publish directory `dist`.
- **Cloudflare Pages**: Connect repo (`public/_headers` included) → Build output `dist`.
- **Android APK via PWABuilder**: Once deployed over HTTPS, paste your live URL into [PWABuilder](https://www.pwabuilder.com), verify manifest (`manifest.json` + 192/512/maskable icons) and Service Worker (`sw.js`), then click **Package for Stores → Android** to generate your signed APK/AAB.
