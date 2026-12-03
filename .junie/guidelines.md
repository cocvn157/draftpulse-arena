# DraftPulse Blitz — JetBrains Junie Engineering Guidelines

## Architecture Rules
1. **Pure Deterministic Simulation (`shared/blitzEngine.ts`):**
   - Zero `Math.random()`, `Date.now()`, `performance.now()`, or DOM/Canvas APIs inside `shared/blitzEngine.ts`.
   - All randomness must flow through `fnv1a32` + `mulberry32Step(rngState)` stored inside `BlitzState`.
   - `stepSimulation(state, dtMs, cmd)` must remain pure and immutable-friendly so identical `(seed, dtMs, commandLog)` replays produce bit-identical scores, wave positions, and Adaptive AI Coach states.

2. **Tactical Mechanics & Timing Contracts:**
   - Arena logical dimensions: `960 × 560`.
   - Critical Smite window around River Spire lock: `±180ms` (`CRITICAL_SMITE_WINDOW_MS = 180`), outer capture window `±420ms` (`OUTER_SMITE_WINDOW_MS = 420`).
   - Adaptive Opponent AI Coach evaluates player predictability (lane focus entropy, ward cadence, smite bias) and updates `aiCoach.strategy` deterministically without external network calls.

3. **Broadcast UI (`web/`) & Anti-Slop Standards:**
   - Use bundled `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono` with `tabular-nums` for all clocks, telemetry, and scores.
   - Keep UI chrome neutral obsidian-slate (`#0B0F17`, `#131A26`, `#1B2434`) with `#0284C7` / `#38BDF8` cyan and `#F59E0B` amber accents. Never introduce purple gradients, emojis in labels, or `animate-pulse` / `transition-all`.

4. **Verification Gate:**
   - Run `npm.cmd run test` (`48+` Vitest assertions) and `npm.cmd run build` before any commit.
