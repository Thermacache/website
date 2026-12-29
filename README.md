> **Moved.** The website now lives in [Thermacache/thermacache-website](https://github.com/Thermacache/thermacache-website). This repository is kept only for its history and will be retired.

# ThermaCache AI website

Marketing site and pilot-request flow for ThermaCache AI. It is a single-page React app with a scroll-driven 3D cluster story and a short status section that lists only results measured on real GPUs. It installs as a PWA, and one serverless function handles pilot requests.

Design direction: "Ember and Slate" palette ([Color Hunt](https://colorhunt.co/palette/1919192d4263c84b31ecdbba)), with Oxide Computer as the lead reference. The approved Phase 1 proposal has the full rationale.

---

## Stack

| Layer | Choice |
|---|---|
| Build | Vite 8, TypeScript 5.9 (strict) |
| UI | React 19, react-router 7, plain CSS (one file per component, design tokens in `src/styles/global.css`) |
| 3D | three + @react-three/fiber, lazy-loaded in its own chunk |
| Motion | motion (`LazyMotion` + `m`, `reducedMotion="user"`) |
| Icons | lucide-react (plus a custom GitHub mark) |
| Fonts | Fontsource variable: Archivo (display, width axis), Geist (text), JetBrains Mono (data) |
| PWA | vite-plugin-pwa (Workbox `generateSW`, prompt-to-update) |
| Pilot API | Vercel Function `api/pilot.ts` → Resend (email), optional Supabase (storage) |

## Run it

Requires Node 20.19+ (tested on Node 22).

```bash
npm install
npm run dev        # http://localhost:5173, also serves /api/pilot locally
npm run typecheck
npm run build      # tsc -b && vite build → dist/
npm run preview    # serve dist/ at http://localhost:4173 (static only, no /api)
```

`npm run dev` loads `.env` and runs `api/pilot.ts` through a small Vite middleware, so you can test the form end to end locally. With no keys set, the form shows an honest "not set up yet, nothing was sent" error (HTTP 503).

## Environment variables

Copy `.env.example` to `.env` for local work. In production, set them in **Vercel → Project → Settings → Environment Variables**. All of them are server-side only. None reach the browser bundle.

| Variable | Required | Purpose |
|---|---|---|
| `PILOT_NOTIFY_EMAIL` | yes | Inbox that receives each pilot request. Set it to the founder's address. It is never shown on the site or shipped to the client. |
| `RESEND_API_KEY` | yes | API key from [resend.com](https://resend.com). |
| `PILOT_FROM_EMAIL` | recommended | Sender, e.g. `ThermaCache <pilots@thermacache.ai>`. Must be on a domain verified in Resend. The default `onboarding@resend.dev` only delivers to the Resend account owner's own address. |
| `SUPABASE_URL` | optional | If set (with the key below), every request is also stored in the `pilot_requests` table. |
| `SUPABASE_SERVICE_ROLE_KEY` | optional | Service-role key. Server-side only, never in client code. |
| `SITE_URL` | optional (build time) | Canonical/OG base URL. Defaults to `https://thermacache.ai`. |

If both `RESEND_API_KEY` and `PILOT_NOTIFY_EMAIL` are missing, the API returns 503 and the form says nothing was sent. If email fails but Supabase stored the row, the visitor still gets success, because the request is safe. If both fail, they get an error and their answers stay saved in the browser.

### Supabase (optional)

Run `scripts/supabase.sql` in the Supabase SQL editor. It creates `pilot_requests` with Row Level Security on and no public policies, so only the service-role key can read or write.

## Deploy (Vercel)

1. Push this folder to a Git repo and import it in Vercel. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
2. Add the environment variables above, then redeploy.
3. Add your domain. If it is not `thermacache.ai`, set `SITE_URL` and update `public/robots.txt` and the URLs in `index.html` JSON-LD.
4. Send a test request from `/pilot` and confirm it lands in the inbox.

`vercel.json` adds the SPA rewrite (everything except `/api/*` → `index.html`), long-lived caching for hashed assets and `no-cache` for `sw.js`.

Other hosts work for the static site (`dist/`), but `api/pilot.ts` is written for Vercel's Node runtime. Elsewhere, port it to that host's functions.

## Project layout

```
api/pilot.ts            pilot request handler (validation, honeypot, rate limit, Resend, Supabase)
index.html              SEO head: title, description, canonical, OG/Twitter, JSON-LD, noscript
public/                 favicon.svg, apple-touch-icon, PWA icons, og-image.png, robots.txt
scripts/                make-icons.mjs + og.html (regenerate icons/OG), supabase.sql
src/content/data.ts     every claim on the site
src/scene/              sim.ts (illustrative scene), ClusterScene.tsx (R3F), ClusterSVG.tsx (poster + fallback)
src/sections/           Story (hero + scroll chapters), Sections (status, roadmap, pilot, founder)
src/pages/              Home, Technology, Pilot, Privacy, Terms, NotFound
src/components/         Nav, Footer, PilotForm, PwaPrompt, InstallButton, Logo
src/lib/                env detection, reveal hook
```

To change what the site claims, edit `src/content/data.ts`. Only publish results measured on real GPUs, and don't describe how ThermaCache works internally.

Regenerate icons and the OG image after a logo change: `NODE_PATH=$(npm root -g) npm run icons` (uses Playwright's Chromium).

## Features

- **Scroll story:** one sticky 3D canvas moves through five chapters (light traffic, a cache-only hotspot, even spreading, the ThermaCache outcome, the drop-in gateway). The scene is an illustration, labelled "not measured data", and does not show how ThermaCache decides.
- **3D safety:** three.js loads on idle in a separate chunk, after an SVG poster has rendered. No WebGL, a lost context or `prefers-reduced-motion` all fall back gracefully. Rendering pauses off-screen.
- **Status:** the one result measured on real GPUs, and what has not been tested yet.
- **Pilot form:** validation on blur, focus moves to the first error, draft autosaves in the browser, offline detection, honeypot, and honest messages for 503 / 429 / network errors. It never shows success unless the server confirms.
- **PWA:** manifest, icons, Workbox precache, install button where supported, update toast.
- **Accessibility:** skip link, landmarks, visible focus rings, a mobile menu with focus trap, labelled inputs, SVG alt text, reduced motion respected.
- **SEO:** per-route titles, meta description, canonical, Open Graph and Twitter card, JSON-LD, robots.txt.

## Known limitations

- **Domain** defaults to `thermacache.ai` (canonical, OG, JSON-LD, robots.txt). Change it if it differs.
- **Email delivery** needs a Resend key and a verified sending domain. Until then the form honestly reports that nothing was sent.
- **Rate limiting** is in memory per function instance: fine against casual abuse, not a hard guarantee. Add Vercel Firewall rules or Upstash if spam appears.
- **No prerendered HTML per route.** Crawlers that do not run JS see the shared `index.html` head and the `<noscript>` summary. Add prerendering if `/technology` needs its own search snippet.
- **3D bloom** is approximated with additive halos rather than a post-processing pass, to keep the chunk smaller and mobile GPUs cooler.
- **Styling** uses plain CSS files per component, not CSS Modules. Class names are prefixed by section to avoid clashes.
- **All numbers in the 3D scene are illustrative.** They are labelled that way and must not be quoted as results.
