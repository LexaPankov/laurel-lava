# Madeira Trail Tales — Laurel & Lava prototype

Working prototype for the i-DEMO Hackathon 2026 (Team 3, Play Madeira).
Vanilla HTML/CSS/JS, no build step, no backend. Leaflet 1.9.4 is vendored in `vendor/`.

## Run

Camera and GPS need a secure context (HTTPS or `localhost`).

```bash
cd madeira-trail-tales
python3 -m http.server 8000     # then open http://localhost:8000
```

To test on a phone, host the folder over HTTPS:

- **Netlify Drop**: drag the folder onto https://app.netlify.com/drop (no account needed for a temporary URL).
- **GitHub Pages**: push the folder to a repo, then Settings → Pages → Deploy from branch → `main` / root.

## Demo script (about 90 seconds)

1. Turn on **Demo mode** (top right). Pick *Simulate weekday* to show the bonus.
2. Open **Laurel & Lava** → chapter 1 → *Simulate arrival*. The same distance check as real GPS runs; +100 points +50 weekday bonus.
3. *Open Laurel lamp filter* → drag the crown → shutter → Download / Share. The chapter becomes Completed.
4. Chapter 4 → simulate arrival at the chapel (the caves are closed) → Lava glow filter.
5. **Rewards** → *Buy local in São Vicente* → Enter code → *Use demo code*: points go to the community goal. Redeem a simulated voucher.
6. **Storybook** tab: 2/5 photographs, unlocked story artifacts, locked pages for stops still to visit. *Share* opens the phone share sheet (Instagram, WhatsApp…); *Share my collection* makes one 1080×1350 image of the whole book.
7. **Community** tab: post a Storybook photo with a tip; sample posts are labelled.
8. Switch to *Simulate weekend*: the "When to go" panel asks visitors to choose a weekday.

## What is real and what is simulated

| Feature | Status |
|---|---|
| Geolocation check-in (watchPosition, haversine distance, per-chapter radius, accuracy gate) | Real |
| Camera (getUserMedia), 5 canvas filters, capture, download, Web Share with files | Real |
| Face tracking (MediaPipe Face Landmarker, up to 4 faces): laurel crown on every head with a draggable oil lamp (ch1), a hopping Madeira firecrest on your head (ch2), open your mouth to bite the espetada (ch5) | Real, runs on the device |
| Person segmentation (MediaPipe selfie segmenter): lava glow and molten aura (ch4) and laurel-forest mist (ch3) behind the visitor | Real, runs on the device |
| Points, weekday bonus, one-time rewards, badge, localStorage persistence | Real (client-side only) |
| QR scan (native BarcodeDetector, Chrome on Android) and code entry | Real input; codes are demo codes |
| Digital Storybook: photos saved per chapter in IndexedDB, artifacts, progress, collection image | Real (on this device) |
| Sharing: Web Share API with files → system share sheet (Instagram, WhatsApp…); download fallback | Real. Instagram has no web API to post directly, so the share sheet is the route |
| Community feed: your own posts and likes | Real, stored on this device only |
| Community feed: other travellers' posts | **Sample posts**, labelled in the UI |
| Crowd levels and capacity | **Simulated** (`MockCrowdProvider`) |
| Community goal baseline | **Simulated** |
| Partner rewards / vouchers | **Simulated**, no partnership confirmed |
| Waypoints | Estimates from the briefing, except São Vicente caves (confirmed) |

Anti-farming is client-side only (each chapter/mission/reward counts once per device). A production
version needs server-side verification of check-ins and codes.

## Adding a teammate's experience

Create `js/experiences/<id>.js` and add a `<script>` tag for it in `index.html` before `js/app.js`:

```js
MTT.registerExperience({
  id: 'my-route', status: 'playable',          // 'draft' shows a card without play
  title: '...', character: '...', trail: '...', area: '...', summary: '...',
  whyAlternative: '...', durationText: '...', routeNote: '...',
  facts: [{ value: '5 km', label: 'distance' }],
  mapCenter: [lat, lon], mapZoom: 13,
  rules: { chapterPoints: 100, weekdayBonusMultiplier: 1.5 },   // optional overrides
  safety: ['...'],
  badge: { id: '...', name: '...', text: '...' },
  chapters: [{
    id: 'ch1', n: 1, title: '...', place: '...', story: '...', source: '...',
    notice: 'optional warning',
    filter: 'laurel-lamp',               // any id in MTT.filters
    radiusM: 100,
    points: [{ lat, lon, label: '...', status: 'confirmed' | 'estimate' }]  // one or more unlock points
  }],
  missions: [{ id, chapter, title, text, points, verify: 'self' | 'weekday' | 'code', demoCode, options }],
  rewards: [{ id, title, where, cost }],
  communityGoal: { title, target, demoBaseline, note },
  crowdProfile: { capacityPerHour, weekday, weekend, peakHours: [11, 16] }   // demo only
});
```

New filters: add an entry to `MTT.filters` in `js/filters.js` with `draw(ctx, W, H, t, state)`.
`state.face` gives tracked face geometry in canvas pixels (`cx, cy` forehead, `w, h`, `angle`, `chin`, `mouth`, `lm` = 478 landmarks) or `null`;
`state.mask` is a person mask canvas when the filter sets `needsMask: true`.
Custom art: see `assets/README.md` (e.g. a Blender-rendered PNG crown).

MediaPipe (Apache 2.0) and its models are bundled in `vendor/mediapipe` and `models/`, so nothing loads from a CDN.
They load the first time the camera opens (about 13 MB, cached afterwards).

Real crowd data: implement `getLevel(experience, date)` (see `js/services.js`) and assign it to
`MTT.crowd`. No external API is connected today.

## Files

- `js/registry.js` — experience registry and default rules
- `js/services.js` — crowd provider interface + mock, localStorage store, distance helpers
- `js/filters.js` — procedural canvas filters
- `js/camera.js` — camera, render loop, photo fallback, capture
- `js/app.js` — views, game logic, Storybook, sharing, community feed
- `js/community-demo.js` — sample feed posts (demo only)
- `js/experiences/` — route data (Laurel & Lava + teammates' draft cards)

Sources for all Laurel & Lava content: the mentor's *Chão dos Louros — Trail Briefing*.
