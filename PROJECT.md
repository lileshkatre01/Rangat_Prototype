# Rangat (working name) — Source of Truth (`PROJECT.md`)

> **Status:** Active Prototype Sprint (Demo Target: **30 December 2026**) -> Followed by **4-Month Full Production Build (Jan – Apr 2027)**  
> **City Focus:** Nagpur, Maharashtra (18+ users; viewing requires no account)

---

## 1. Product Vision & Positioning

**Rangat** is a map-first daily city activity and festival live-guide web app (installable PWA) for **Nagpur**.  
People discover what is happening nearby **today**, decide effortlessly with friends on WhatsApp, check in safely, share 24-hour Moments, collect local Passport Stamps, and navigate crowded festival days calmly.

- **Strava** tracks how you move. **Rangat** tracks how you live your city.
- **Snapchat** shows what friends are doing. **Rangat** shows what your city is doing right now.
- **Core Loop:** *Discover -> Check In / Go -> Share a Moment -> Friend Saves / Plans -> Explore More.*

### Key Differentiators (Beyond Existing Apps)
1. **Time-Lens Map (`Right Now` / `Today` / `Weekend` / `Festival Mode`):** Map pins and highlights adapt to time of day (Morning chai/poha & runs, Afternoon college events/open mics, Evening live hangouts, Weekend drives, Festival live guides) with a **Freshness Badge** showing exact age of live info.
2. **Zero-Chat WhatsApp Decision Cards:** No competing chat inbox. Create a plan (`Place + Meet Point + Time + Budget tag`) -> share formatted WhatsApp summary + link -> friends tap **`In / Maybe / Out`** + quick tags (*"Bringing bike"*, *"15m late"*), with an optional **Minimum Crew Lock** (e.g., *"Confirmed if 3+ In"*).
3. **"Should I Go?" Vibe Chips (No Comment Threads in v1):** Replace toxic/unmoderated comments with 3 structured tags: Crowd (`Quiet / Lively / Packed`), Vibe (`Chill / Energetic / Student / Family`), Entry (`Free / No Wait / 15m Queue`).
4. **Nagpur Passport Stamps (Anti-Vanity Social):** No follower counts. Reward visiting free local heritage, street food, and community events with illustrated local stamps and monthly challenges.
5. **Festival Safe Corridor + Metro + Offline Resilience:** Live route line, **nearest Nagpur Metro stations**, drinking water / washrooms / exits / parking / medical pins, trilingual **English / मराठी / हिन्दी** 60-second Story Cards, `Call 112`, and local offline caching for congested festival zones.
6. **Community Broadcasts & Radius Alerts (e.g., Mahaprasad Bhandara):** Organisers/volunteers at community kitchens, bhandaras, or hydration seva snap a photo of the meal/menu (e.g., *fried rice, curry, prasad*), drop a map pin, and set a **custom notification radius** (`500 m – 5 km`) so nearby users inside that radius receive an instant alert.

---

## 2. Two-Stage Delivery Roadmap

### Stage A: 4-Day Web Prototype (Dec 26 – Dec 30, 2026)
Built **frontend-first** with clean repository abstractions (`DataRepository`) so curated Nagpur sample data works reliably on stage without network/OAuth/DB flakiness, and later swaps cleanly to Supabase in Stage B.  
**Rule:** Sample data MUST be clearly labeled (`Sample Demo Data`).

- **Proto-Phase 1 (Foundation & Live Nagpur Map — Dec 27):**
  - `PROJECT.md`, React + TypeScript (strict) + Vite + Tailwind CSS v4 + MapLibre GL JS.
  - Interactive Nagpur map (`OpenFreeMap Liberty` + inline OSM raster fallback), clustering, category chips (`food, event, concert, sport, culture, social`), Time-Lens filter (`Now, Today, Weekend`), `"Near Me"` radius (`2, 5, 10 km`) around selectable Nagpur anchors or GPS, searchable Nagpur localities, Place/Event detail drawer, and free Google Maps Directions deep-link.
  - Mobile-first 5-tab navigation (`Map, Feed, Add, Plans, Me`) with desktop projector preview frame.
- **Proto-Phase 2 (Core Loop — Dec 28):**
  - **Feed:** 24h Moments with Vibe chips, Cheers, `"Take me next time"` (Save), and freshness timestamps.
  - **Add:** Simulated client-side Moment upload (EXIF-strip canvas preview + 140-char caption) and Organiser Pin-Drop event creator persisted in `localStorage` for live demo.
  - **Plans & Me:** WhatsApp-ready Plan builder (`In / Maybe / Out`, Crew Lock, Copy Invite) and Nagpur Passport Stamps + Monthly Challenge.
- **Proto-Phase 3 (Festival Live Guide & Safety Preview — Dec 29):**
  - Poddareshwar Ram Navami Shobha Yatra + Gudi Padwa route toggle, route line, checkpoints, amenities (water, toilets, exits, parking, metro), trilingual `EN / मराठी / हिन्दी` Story Cards, `Call 112`.
  - Interactive **Demo Controls Drawer** (Volunteer checkpoint tap + crowd simulator recalculating Arrival Time Range live, plus Report -> Moderation Queue preview).
- **Proto-Phase 4 (Polish & Staff Demo Prep — Dec 30 Morning):**
  - Sunlight high-contrast audit, responsive/projector check, tile fallback test, production `vite build` verification, zero console errors.

### Stage B: 4-Month Full Production Project (Jan – Apr 2027)
- **Month 1 (Jan 2027):** Supabase project (Postgres + PostGIS), SQL migrations in `supabase/migrations` with **RLS enabled in every table-creation migration**, Auth (Google PKCE with safe callback handling — prefer Cloudflare Pages/Vercel + `BrowserRouter` over `HashRouter` if private repo & clean OAuth URLs are approved), `18+` & DPDP privacy notice, `ST_DWithin` Near Me RPC, Organiser request/invite workflow + pin-drop event publishing.
- **Month 2 (Feb 2027):** Private Storage bucket + canvas EXIF-strip (`1280px` ~200 KB + `320px` ~30 KB thumb) + cached signed URLs (thumbnails in feed to protect `5 GB` egress), server-checked GPS check-ins (venue-specific `checkin_radius_m`, default `150 m`), canonical `friendships`, `cheers`, `saves`, `moderation_logs`, and admin queue with 2h/3h IT Rules alerts.
- **Month 3 (Mar 2027):** Public read-only Plan preview via `share_code` + authenticated `plan_replies`, Passport Stamps & challenges, `route_volunteers`, along-route `ST_LineLocatePoint` arrival pace + 10-min volunteer heartbeat pings, trilingual festival content, and PWA Service Worker offline caching.
- **Month 4 (Apr 2027):** Vitest suite (logic + **every RLS policy**), 20-user Nagpur scout beta, physical route rehearsal walk, organiser written permission/MOU, **Pilot Target:** Gudi Padwa (`7 April 2027`) or Ram Navami (`15 April 2027`).

---

## 3. Tech Stack & Map Configuration (Free Tiers Only)

- **Frontend:** React 19, TypeScript (`strict: true`), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`
- **Map Engine:** `maplibre-gl` (no API key required)
- **Map Tiles:** `VITE_MAP_STYLE_URL` defaulting to `https://tiles.openfreemap.org/styles/liberty` (Noto Sans glyphs), with automatic fallback to OpenStreetMap raster tiles if vector style fails to load
- **Directions:** Free deep link `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>` (no paid Google Maps SDK)
- **Routes:** Authored on `geojson.io`, stored as GeoJSON `[longitude, latitude]`
- **Coordinates Standard:** Always `[longitude, latitude]` (`GeoJSON` / `MapLibre` / `PostGIS` convention)
- **Nagpur Default Center:** `[79.0882, 21.1458]` (Sitabuldi / Zero Mile core)
- **Map Bounds:** `[[78.75, 20.85], [79.45, 21.48]]` (covers Nagpur city, MIHAN, Hingna, Kamptee, Koradi, plus nearby weekend drives like Zilpi/Butibori/Ramtek approach), `minZoom: 9`, default `zoom: 12.2`
- **Hosting / Auth Note:** Production hosting must handle Supabase OAuth PKCE callback cleanly without colliding with `#/` hash routes (either root callback interception before `HashRouter` on GitHub Pages, or free Cloudflare Pages/Vercel with `BrowserRouter` + private repo).
- **Backend (Stage B):** Supabase Free Tier (`500 MB` DB, `1 GB` Storage, `5 GB` Egress/mo; keep-alive cron required to prevent 7-day inactivity pause).

---

## 4. Corrected Production Data Model (Fixes Applied)

| Table | Key Columns & Constraints | Gap Fixed |
| :--- | :--- | :--- |
| `profiles` | `id`, `username`, `avatar_path`, `is_18_confirmed`, `privacy_accepted_at`, `role (user/organiser/volunteer/admin)`, `trusted`, `approved_moments_count` | DPDP consent timestamp + trusted promotion counter |
| `organiser_requests` | `id`, `user_id`, `org_name`, `reason`, `status`, `reviewed_by`, `created_at` | Missing organiser verification flow |
| `places` | `id`, `name`, `category`, `description`, `area_name`, `opening_hours`, `checkin_radius_m (default 150)`, `location (geography Point + GIST)`, `created_by`, `verified` | Added opening hours, locality search, custom radius, spatial index |
| `events` | `id`, `place_id (nullable)`, `title`, `category`, `description`, `location (nullable geography Point + GIST)`, `starts_at`, `ends_at`, `price_inr`, `organiser_id`, `status`, `story_en`, `story_mr`, `story_hi` | Use `COALESCE(events.location, places.location)` to prevent location mismatch |
| `moments` | `id`, `user_id`, `place_id`, `event_id`, `category`, `caption (<=140)`, `vibe_crowd`, `vibe_mood`, `vibe_wait`, `photo_path`, `thumb_path`, `visibility`, `visible_after`, `status`, `created_at`, `expires_at` | Added structured Vibe Chips + `visible_after` parity with check-ins |
| `checkins` | `id`, `user_id`, `place_id`, `event_id`, `method (gps/qr)`, `visibility`, `created_at`, `visible_after` | Cooldown / unique check to block stamp farming |
| `friendships` | `requester_id`, `addressee_id`, `status`, `CHECK (requester_id <> addressee_id)`, unique index on `(LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))` | Prevents duplicate reverse friend rows |
| `cheers` | `id`, `user_id`, `moment_id`, `created_at`, `UNIQUE(user_id, moment_id)` | Split from `saves`; prevents multi-cheer spam |
| `saves` | `id`, `user_id`, `place_id`, `event_id`, `created_at`, unique per user+target | Clean `"Take me next time"` bookmarks |
| `plans` & `plan_replies` | `plans`: `id, creator_id, place_id, event_id, title, meet_point, meet_time, budget_label, min_crew, share_code (random), expires_at`; `plan_replies`: `id, plan_id, user_id, reply (in/maybe/out), note_chip, updated_at, UNIQUE(plan_id, user_id)` | Added `expires_at`, `min_crew`, public `share_code` lookup, unique RSVP |
| `reports` & `moderation_logs` | `reports`: `id, reporter_id, moment_id, reason (nudity/impersonation/harassment/spam), status, created_at, UNIQUE(reporter_id, moment_id)`; `moderation_logs`: `id, target_type, target_id, action, reason, actor_id, complaint_ref, created_at` | Thresholded auto-hide (1 severe or >=2 trusted reports) + IT Rules audit log |
| `routes`, `checkpoints`, `route_amenities`, `route_volunteers`, `checkpoint_updates` | `routes`: `id, event_id, name, line (LineString), total_distance_m`; `checkpoints`: `id, route_id, name, location, seq_no, distance_from_start_m`; `route_amenities`: `id, route_id, type (water/toilet/exit/parking/metro/medical), name, location`; `route_volunteers`: `UNIQUE(route_id, volunteer_id)`; `checkpoint_updates`: `id, checkpoint_id, volunteer_id, update_type (passed/heartbeat), crowd (calm/busy/packed), note, recorded_at` | Fixed SQL keyword (`seq_no`), assigned-volunteer RLS, amenity pins, along-route distance, and heartbeat pings |

---

## 5. Design Tokens & Accessibility

- **Primary Indigo:** `#2E2A5B`
- **Action / Festival Orange:** `#D9561F`
- **Fresh / Calm Teal:** `#0F7A6C`
- **Highlight / Crowd Pink:** `#B33A62`
- **Surface:** White `#FFFFFF` & soft off-white `#F8F8FB` for crisp readability in harsh Nagpur sunlight.
- **Safety UI Rules:** Always render user text via JSX (never `dangerouslySetInnerHTML`); always show `"Updated Xm ago"` on live data; clearly tag sample data in prototype builds.
