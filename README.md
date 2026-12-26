# Rangat — Nagpur City Activity & Festival Live Guide (Prototype)

A map-first web prototype for **Nagpur** showing what is happening nearby today, friend group planning for WhatsApp, 24-hour local Moments, city Passport stamps, and a live Festival Guide.

> **Prototype Note:** This repository currently holds the **Dec 2026 Frontend Prototype** using curated Nagpur sample data (`localStorage`-backed interactions). The 4-month full Supabase + PostGIS + Auth + Realtime execution roadmap is documented in [`PROJECT.md`](./PROJECT.md).

## Run Locally

```bash
npm install
npm run dev
```

## Prototype Features
- **Interactive Nagpur Map:** MapLibre GL JS + OpenFreeMap Liberty vector tiles (zero paid API keys) with OpenStreetMap raster fallback, custom hoverable pill pins, clustering, Time-Lens filters (`Today`, `Right Now`, `Weekend`, `Festival`), and `2 / 5 / 10 km` Near Me radius.
- **24h Moments Feed:** Real Nagpur spot photos, running & hangout selfies, Cheers, `"Take me next time"` saves, and client-side canvas EXIF-strip photo upload preview.
- **WhatsApp-First Group Plans:** Fast `In / Maybe / Out` decision cards with Crew Lock confirmation and formatted WhatsApp invite text.
- **Festival Live Guide:** Poddareshwar Ram Navami Shobha Yatra & Gudi Padwa routes, Water / Restrooms / Exits / Parking / Metro pins, along-route ETA calculator, Volunteer Live Controls, `Call 112`, and trilingual (`English / मराठी / हिन्दी`) Story Cards.
- **Nagpur Passport & Safety:** City exploration stamps, monthly challenge, and India IT Rules `2h/3h` Moderation & Audit Log walkthrough.

## Tech Stack
- React 19 + TypeScript (strict) + Vite + Tailwind CSS v4
- MapLibre GL JS + OpenFreeMap
- GitHub Actions -> GitHub Pages
