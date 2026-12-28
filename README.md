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
src/content/data.ts     every number and claim on the site, with its evidence label
src/scene/              sim.ts (toy cluster model), ClusterScene.tsx (R3F), ClusterSVG.tsx (poster + fallback)
src/sections/           Story (hero + scroll chapters), Sections (architecture, lab, evidence, economics, …)
src/pages/              Home, Technology, Pilot, NotFound
src/components/         Nav, Footer, PilotForm, PwaPrompt, InstallButton, Ev (evidence tag), Logo
src/lib/                env detection, routing-lab model, reveal hook
```

To change a figure, edit `src/content/data.ts`. Every figure carries one of the labels **Measured, Simulated, Target, Assumption, Modelled**, and the UI shows it.

Regenerate icons and the OG image after a logo change: `NODE_PATH=$(npm root -g) npm run icons` (uses Playwright's Chromium).

## Features

- **Scroll story:** one sticky 3D canvas moves through five chapters (light traffic → cache-only hotspot → even spreading → ThermaCache P2C decision → telemetry loop). The scene is a labelled toy simulation ("Illustrative scene, not measured data").
- **3D safety:** three.js loads on idle in a separate chunk, after an SVG isometric poster has already rendered. No WebGL, a lost context or `prefers-reduced-motion` all fall back gracefully. Low-tier devices get a lighter scene. Rendering pauses off-screen.
- **Routing lab:** pick a policy and move traffic skew and load; a deterministic toy model shows cache hit rate against peak temperature.
- **Evidence and limitations:** headline results with their labels, a benchmark table, and the three known weak spots stated plainly.
- **Economics:** the +40% capacity assumption is the first thing you see. Then $3,044.70/GPU/yr with a proportional breakdown, TAM ($1.40B / $2.79B) kept apart from adoption scenarios.
- **Pilot form:** validation on blur, focus moves to the first error, draft autosaves in the browser, offline detection, honeypot, and honest messages for 503 / 429 / network errors. It never shows success unless the server confirms.
- **PWA:** manifest, 192/512/maskable icons, Workbox precache of the app shell and fonts, SPA navigation fallback, install button where the browser supports it, update toast. Pages you have opened work offline. The form needs a connection and says so.
- **Accessibility:** skip link, landmarks, visible focus rings, a mobile menu with focus trap, Esc and scroll lock, labelled inputs with `aria-describedby` errors, SVG alt text for each chapter, contrast-checked palette, reduced motion respected throughout.
- **SEO:** per-route titles, meta description, canonical, Open Graph and Twitter card (1200×630), Organization and SoftwareApplication JSON-LD, robots.txt.

## QA report (12 Dec 2026)

Tested with Playwright + Chromium against the production build (`vite preview`) and the dev server (for `/api`), at **1440×900 desktop** and **390×844 mobile** (touch, mobile emulation).

| Check | Result |
|---|---|
| `tsc -b`, `vite build` | Pass |
| All home sections render, desktop and mobile; 3D canvas renders (SwiftShader WebGL) | Pass |
| Horizontal overflow at 390px on `/`, `/technology`, `/pilot`, 404 | None (scrollWidth = 390) after fix |
| Routes and per-route `<title>` | Pass |
| No WebGL (`--disable-webgl`) | SVG poster shown, no canvas, no errors |
| `prefers-reduced-motion: reduce` | Static frame, no reveal animations hidden, no errors |
| Keyboard: first Tab | "Skip to content" |
| Mobile menu: open, scroll lock, Esc closes and returns focus | Pass after fix |
| Form: empty submit | 4 inline errors, focus on first field |
| Form: no keys configured | HTTP 503 → "not set up… nothing was sent", answers kept |
| Form: offline | Offline notice, submit disabled |
| Form: server success (mocked 200) | Success state, draft cleared |
| API: GET | 405 |
| Service worker | Registers and activates; manifest valid |
| Offline reload of `/technology` after first visit | Renders from cache |
| Founder email in built output | Not present (`grep` of `dist/`) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Console | Only warnings: `THREE.Clock` deprecation from inside R3F, and GPU-stall notices from SwiftShader screenshots. No errors. |

Bundle (gzip): main 116 KB JS + 9 KB CSS; motion features 22 KB (loaded after first paint); 3D chunk 245 KB (lazy, never on the critical path). Precache: 33 files, about 1.7 MB.

Issues found and fixed during QA:
- Mobile overflow of 10px from the economics breakdown amounts. Fixed by making the value column non-shrinking.
- Mobile menu was clipped to zero height once the page had scrolled: the nav's `backdrop-filter` became the fixed sheet's containing block. Removed the filter.
- Fallback SVG GPU labels were hard to read over the boxes. Added a dark halo.
- Earlier passes: stage chips overlapping text on mobile, the lab colour ramp, the energy bar's proportions, the assumption tag wrapping, the hero heading size and a three.js chunk being preloaded on first visit.

Not tested here: real iOS Safari or Android Chrome hardware, real GPU performance, a live Resend send (needs your key), and Lighthouse scores. Run Lighthouse on the deployed URL.

`npm audit` (including dev dependencies) reports 4 moderate advisories in `workbox-build`'s `minimatch`. They are build-time only and not shipped to visitors.

## Known limitations

- **GitHub link** points to `https://github.com/thermacache`, which could not be checked from the build environment. Confirm it, or change `GITHUB_URL` in `src/content/data.ts`.
- **Domain** defaults to `thermacache.ai` (canonical, OG, JSON-LD, robots.txt). Change it if it differs.
- **Email delivery** needs a Resend key and a verified sending domain. Until then the form honestly reports that nothing was sent.
- **Rate limiting** is in memory per function instance: fine against casual abuse, not a hard guarantee. Add Vercel Firewall rules or Upstash if spam appears.
- **No prerendered HTML per route.** Crawlers that do not run JS see the shared `index.html` head and the `<noscript>` summary. Add prerendering if `/technology` needs its own search snippet.
- **3D bloom** is approximated with additive halos rather than a post-processing pass, to keep the chunk smaller and mobile GPUs cooler.
- **Styling** uses plain CSS files per component, not CSS Modules. Class names are prefixed by section to avoid clashes.
- **All 3D and lab numbers are illustrative,** from toy models. They are labelled that way and must not be quoted as results.
