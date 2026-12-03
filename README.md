# DraftPulse Blitz

**Esports Broadcast Macro & Tactical Wave-Control Mini-Game** — Entry #4 for **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** (Category 3: Event Mini-Game + JetBrains `$1,000` AI Bonus).

- **Live Playable Mini-Game:** https://cocvn157.github.io/draftpulse-arena/
- **HD Gameplay Demo:** https://cdn.jsdelivr.net/gh/cocvn157/draftpulse-arena@media/draftpulse-arena-demo.mp4

---

## Overview

Between live tournament pauses, fans take the **Shotcaller Tactical Command Seat** in a fast 60-second macro strategy blitz across three lanes (`Top Ridge`, `Mid Conduit`, `Bot Basin`), the central **River Spire**, and both team Nexuses (`Core Nexus` vs `Bastion`).

### Core Gameplay & Technical Highlights
1. **Pure Deterministic Simulation (`shared/blitzEngine.ts`):** Fixed-step `stepSimulation(state, dtMs, cmd)` powered by FNV-1a seed hashing and pure functional `mulberry32Step` PRNG. Identical `(seed, dtMs, commandLog)` replays yield bit-identical results.
2. **Fog-of-War & Ward Sweeping:** Deploy **Pulse Wards** (`W` or map click) to illuminate river choke points, reveal stealthed **Phantom Raiders**, and sweep rival **Shadow Wards** for combo multipliers.
3. **Critical Smite Timing (`±180ms`):** Capture the contested **River Spire** (`Space` or click Spire) inside the `±180ms` critical window to heal Core Nexus integrity and spawn an empowered **Vanguard** wave.
4. **Adaptive Opponent AI Coach (JetBrains AI Bonus):** Tracks player lane-focus predictability, tempo shift entropy, and river vision coverage in real time, switching dynamically between `Balanced Probe`, `Split Pressure`, `Fog Ambush`, `Spire Contest`, and `Lane Overwhelm` with live timestamped telemetry.
5. **Broadcast Telemetry UI (`web/`):** Built with React 19, TypeScript, bundled `@fontsource/ibm-plex-sans` & `@fontsource/ibm-plex-mono` tabular figures, Lucide icons, Web Audio broadcast chimes, and responsive desktop/mobile controls.

---

## Controls

| Input | Action |
| --- | --- |
| `1` / `2` / `3` or Click Lane | Focus tactical wave rally (`Top Ridge`, `Mid Conduit`, `Bot Basin`) |
| `W` or `Shift + Click` Map | Deploy Pulse Ward (`20` Stamina) to sweep Fog of War |
| `Space` or Click Charging Spire | Fire Lane Burst Strike / Critical River Spire Smite (`16` Stamina) |
| `R` | Reset match on active seed |

---

## Local Development & Verification

```bash
npm.cmd install
npm.cmd run test        # 53 deterministic engine & UI tests (Vitest)
npm.cmd run build       # TypeScript check + Vite static bundle -> dist/
npm.cmd run dev         # Local dev server
```

### JetBrains IDE Integration (`.idea/` & `.junie/`)
- `.junie/guidelines.md` enforces deterministic engine purity and UI telemetry standards.
- `.idea/runConfigurations/` provides ready-to-launch **Dev Server** and **Vitest Suite** configurations.

---

## License

MIT License — Copyright (c) 2026 Luu Quoc Trung (`@cocvn157`).
