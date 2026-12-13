# Validation

Observed 2026-12-13.

## Passed

- JavaScript syntax check on the assembled native module.
- Eight Node.js API tests: missing configuration; anonymous visitor hashing and signed sessions; same-origin/method checks; malformed/oversized requests; elapsed-time caps; signature tampering and negative duration; database rate limits; aggregate output and sanitized failures.
- Real Chrome WebGL load with the pinned CDN, no JavaScript or shader errors. Initial desktop scene: **38 draw calls**, **17 instanced static part batches**, 75 characters (48 students + 27 faculty). Exact call count varies with LOD, visible routes, badges and selection.
- Four stage URLs plus the complete fifth stage: each loads one canvas and dismisses the loader without an error.
- Teacher search for 蔡淵裕; correct specialty and official source link; teacher selection opens the card and flies the camera.
- Exhibit search for 天線; correct detail card and a completed **160 × 160** rendered thumbnail.
- Night preset: night colors and illuminated windows / lamps visible.
- Route selection and journal filtering: route-specific departure records shown.
- About → Visitor records: missing-backend message displays honestly without sample counts.
- English page navigation and labels verified.
- Mobile **390 × 844** layout: vertical toolbar, collapsed time controls, teacher search, 34% bottom detail sheet; desktop viewport restored afterward.
- Specified OrbitControls mapping confirmed: `ONE=PAN`, `TWO=DOLLY_ROTATE`. Device-pixel-ratio caps and reduced-motion change listener are present in the implementation.
- Actual Supabase schema installed on authorized `classroom-live`; transaction-scoped database checks passed for idempotent starts, monotonic heartbeat updates and 30-day calendar aggregation. Tests rolled back. After testing: **0 actual visits; RLS enabled; anon SELECT denied; anon RPC writes denied**.

## Practical limits

- The original specification's unrelated policy-city character archetypes were adapted to the requested four student years, graduate students and faculty. The implementation uses 22 exhibit archetypes.
- Learning progression, routes and numerical exhibit facts are explicitly illustrative; they are not verified curriculum requirements or actual awards. All 27 faculty profiles carry their source links.
- Teacher nameplates use collision avoidance; crowded or UI-covered labels can be hidden. Every teacher is available through the searchable faculty list.
- The selected-object camera framing shifts the look-at center left so the subject remains visible to the right of the left-hand card.
- Physical two-finger gestures, OS reduced-motion toggling, CDN outage simulation and spoken audio have not been tested on real mobile hardware. Responsive layout, gesture configuration and their handlers have been checked.
- Visitor statistics require the Vercel server-side Supabase key. See README for exact setup. Deployment status is recorded separately once published.
