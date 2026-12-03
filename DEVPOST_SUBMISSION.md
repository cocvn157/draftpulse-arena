# DraftPulse Blitz — Devpost Submission

## Track & Prize Category
- **Hackathon:** Cloud9 × JetBrains: Sky's The Limit Hackathon 2026
- **Primary Category:** Category 3 — Event Mini-Game (`$6,000` 1st / `$2,000` 2nd)
- **Bonus Track:** JetBrains AI & IDE Bonus (`$1,000`)

---

## Elevator Pitch
**DraftPulse Blitz** puts fans into the **Shotcaller Tactical Command Seat** during 60-second esports broadcast intermissions. Players coordinate three-lane wave tempo, sweep Fog of War with Pulse Wards, intercept rival Phantom Raider ganks, and nail `±180ms` River Spire smites—while an **Adaptive Opponent AI Coach** reads their predictability in real time and shifts counter-strategies live on the broadcast telemetry feed.

---

## 100% Original IP & Mechanical Distinction
- **Zero third-party game assets or trademarks:** Built entirely around original tactical concepts (`Top Ridge`, `Mid Conduit`, `Bot Basin`, `River Spire`, `Pulse Ward`, `Shadow Ward`, `Phantom Raider`, `Core Nexus`, `Bastion`, and `Spire Vanguard`).
- **Distinct from kinetic dodge/parry mini-games:** DraftPulse Blitz is a real-time **macro wave-control, vision-sweeping, and objective-smite** command game with deterministic seed replayability.

---

## JetBrains AI & IDE Workflow Story (`$1,000` Bonus)
1. **`.junie/guidelines.md`:** Codifies strict architectural boundaries—zero `Math.random()` or DOM calls in `shared/blitzEngine.ts`, fixed `±180ms` critical smite contracts, and `tabular-nums` HUD rules so JetBrains Junie / AI agents can safely evolve game logic without breaking determinism.
2. **`.idea/` Run Configurations:** Includes `Dev_Server.xml` and `Vitest_Suite.xml` plus `.iml` module metadata for one-click JetBrains WebStorm / Rider execution.
3. **Adaptive Opponent AI Coach Telemetry:** Inside `shared/blitzEngine.ts`, `evaluateAiCoach()` scores lane-focus concentration (`predictabilityPct`), rotation entropy (`tempoShiftPct`), and `wardCoveragePct` every `2.5s`, switching counter-strategies (`fog_ambush`, `split_pressure`, `spire_contest`, `lane_overwhelm`) and emitting confidence-scored directives to the broadcast sidebar.

---

## Architecture & Verification
- `shared/blitzEngine.ts` — Deterministic `960×560` simulation engine (`fnv1a32`, `mulberry32Step`, `stepSimulation`, `evaluateAiCoach`, `replayMatch`, `buildBroadcastCard`).
- `web/` — React 19 + TypeScript broadcast control-room UI with bundled IBM Plex Sans / IBM Plex Mono fonts, HTML5 Canvas fog-of-war & smite reticle renderer, Web Audio synthesizer, and `localStorage` best-score / seed persistence.
- `tests/` — `53` Vitest unit and UI integration tests covering wave collision physics, ward reveal geometry, `±180ms` critical smite boundaries, AI coach strategy transitions, and replay seed determinism.

---

## Links
- **GitHub Repository:** https://github.com/cocvn157/draftpulse-arena
- **Live Playable Mini-Game (GitHub Pages):** https://cocvn157.github.io/draftpulse-arena/
- **HD Demo Video (jsDelivr CDN):** https://cdn.jsdelivr.net/gh/cocvn157/draftpulse-arena@media/draftpulse-arena-demo.mp4
