# ADR-0005: Preserve GPS Speedometer (`motion.tsx`) Under `Tools` and `History`

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** NetPilot `v1.5.0` shipped a complete GPS Speedometer & Trip Logger (`motion.tsx`, `motionTrackerService.ts`, `motion_trips` SQLite table, foreground-service background recording, HUD mirror, GPX/CSV export) as its 4th bottom tab. `docs/upgrade.md` Section 6 specifies **5 primary tabs** (`Home`, `Network`, `Device`, `Tools`, `History`) and does not mention a GPS speedometer tab.
- **Decision:**
  1. Preserve the GPS Speedometer functionality intact — do not delete working code or user trip export capabilities.
  2. Relocate its entry point to **`Tools → GPS Speedometer`** (and optional Home quick action).
  3. Surface recorded trips inside **`History → Trips`** alongside Events, Speed Tests, Signal Logs, Sessions, and Reports.
  4. Refactor its oversized `motion.tsx` (1,044 lines) into modular components styled with the NetPilot matte `unslop` design system (Stage 5).
- **Consequences:**
  - *Positive:* Zero feature regression from NetPilot `v1.5.0`, strict adherence to the 5-tab navigation model.
  - *Negative:* Slight refactoring cost in Stage 5 to decompose `motion.tsx` and retire `MotionGauge`'s neon styling.
