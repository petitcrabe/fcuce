# 逢甲通訊島 · Communications Island

A procedural Three.js 0.160.0 campus diorama: 12 connected hexagonal islands, 50 illustrative learning exhibits, all 27 faculty listed on the department website as checked on 2026-12-13, and 48 students across five cohorts.

The complete frontend is **one `index.html`**, with native ES Modules and an importmap. No React, build tools, external textures, models or fonts. Three.js and the five allowed addons load from jsDelivr. All scene content, faculty, activities, routes and lighting keyframes live in the single `DATA` object at the top of the module. Geometry and textures are generated locally with seeded randomness. An extra Vercel function is necessary for secure, persistent visitor statistics.

## Run

Serve this directory with any static HTTP server. For example: `python -m http.server 8080`. Open `http://localhost:8080`. The 3D frontend works without a backend; the visitor-records dialog explicitly reports an unconfigured service instead of displaying mock numbers.

- `?lang=en`: English interface and faculty introductions.
- `?stage=1`: sky, water, islands, bridges and labels.
- `?stage=2`: building kit, 50 models, furniture, terrain, forests, clouds.
- `?stage=3`: searchable guide, cards, highlights, camera flights.
- `?stage=4`: students, teachers, routes, badges and journal.
- Default / `?stage=5`: complete experience, onboarding and analytics.
- `?capture=1`: omit onboarding and analytics for screenshots and automated checks.

Every stage is an executable view of the same standalone artifact. No build step is needed.

## Controls

Desktop: drag to rotate, wheel to zoom, arrow keys to rotate, Escape to close the detail card. Touch: **one finger pans; two fingers rotate; pinch zooms**. Drag the mobile sheet handle to expand it. The teacher nameplates are always eligible for display; collision handling hides overlapping labels, and every teacher remains accessible through the Faculty tab. Teacher cards offer explicitly labeled synthesized narration.

The clock advances 10 in-world minutes per simulation second. Pausing freezes scene animation. OS reduced-motion settings freeze clock, water, clouds, students and route motion, disable camera flights and damping, and switch route patterns to static dashes; changes are observed immediately.

## Vercel + Supabase

Target repository: `petitcrabe/fcuce`; target Vercel project: `fcuce`.
Selected database: existing Supabase **classroom-live**, project `wzfdlzktynujlnvlhszz`.

1. Execute `supabase/schema.sql` in that project's SQL editor. It adds only `ce_visits` and three namespaced functions. Existing application tables are untouched.
2. In the Vercel project's **server-side environment settings**, set `SUPABASE_URL=https://wzfdlzktynujlnvlhszz.supabase.co` and either `SUPABASE_SECRET_KEY` (new secret key) or `SUPABASE_SERVICE_ROLE_KEY` (legacy service-role JWT). Never use a `PUBLIC_` prefix or put these values in HTML or Git.
3. Optionally set a stable `ANALYTICS_SIGNING_SECRET` for signed session tokens and visitor hashing. If omitted, the server derives both from the Supabase server key. Changing that key changes visitor identity hashes; use a dedicated stable secret when rotating backend keys.
4. Deploy to Vercel. The supplied `vercel.json` selects a framework-free project with a Node.js function at `/api/visits`.
5. Open About → Visitor records. Verify a new session, then return after 15 seconds to see updated active time. `?capture=1`, Do Not Track and Global Privacy Control skip tracking.

No credentials are included in this repository. Missing configuration returns HTTP 503 `NOT_CONFIGURED`.

## Statistics definition

- Visits: one session per page load; repeated backend starts with the same session are idempotent.
- Unique visitors: distinct keyed hashes of a random browser UUID saved in localStorage. Different browsers/devices and cleared storage count separately; these are not verified individual people.
- Average stay: average cumulative seconds with the page visible, reported every 15 seconds and on hiding/leaving. A signed session token, server elapsed-time cap, 8-hour limit and monotonic SQL update prevent duplicate or inflated heartbeat totals.
- Daily records: Asia/Taipei visit-start date; the last 30 dates are displayed, including zero-visit days. Cross-midnight sessions are attributed to their start date.
- Only aggregate statistics are public. RLS and grants deny direct anon/authenticated access to raw sessions and privileged RPCs. No raw IP, name, email, location or user-agent is stored.
- Ten new sessions per browser hash per minute are allowed. This is a demo-level abuse control, not a bot-proof analytics platform; public visitors can reset browser identity.

## Data and presentation

See `SOURCES.md`. Teacher names, titles and specialties come from the department's public faculty pages. Course topics are adapted from the undergraduate overview. Scene activities, paths, stage labels, exhibit counts and student celebrations are explicitly illustrative, not actual timetables, enrollment counts, placements or award claims. Faculty characters are generic procedural figures, not portraits. The preview and favicon are generated from the original scene/geometry; no department photo is downloaded.

Run backend checks with `npm test` (no dependency installation required). See `VALIDATION.md` for observed browser results and limitations.
