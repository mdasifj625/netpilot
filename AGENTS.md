# AGENTS.md — NetPilot Engineering Instructions

This repository builds **NetPilot** (`com.superhero.netpilot`), a local-only, ad-free, production Android device & network diagnostics suite built on an **Expo SDK 58 prebuild shell** (`expo-router`, `expo-sqlite`, `expo-location`, config plugins) with **pure React Native TurboModules (Kotlin + Codegen)**.

## Mandatory Rules

1. **Zero fake data in production.** Never populate screens, native wrappers, repositories, or web fallbacks with hardcoded signal readings, fake SSIDs, simulated speed tests, or fabricated hardware specs. Use explicit discriminated results (`available` / `unavailable` with reason). Test fixtures live strictly in `__tests__/`, `__mocks__/`, or Kotlin `src/test/`.
2. **Pure Kotlin TurboModules.** Local modules under `modules/*` must use React Native Codegen (`Native*Spec.ts`) + Kotlin `BaseReactPackage` / `TurboModule` implementations. Do not introduce new `expo-modules-core` dependencies in `modules/*`.
3. **Never block the UI thread.** Run telephony scans, Wi-Fi parsing, LAN sweeps, HTTP/TLS probes, hashing, database batch writes, and sensor listeners off the main thread using Kotlin coroutines/executors or async JS calls.
4. **Permissions & lifecycle safety.** Request and verify runtime permissions before protected API calls. Catch `SecurityException`, `UnsupportedOperationException`, and API-level gaps cleanly with typed reasons—never swallow exceptions silently. Unregister `TelephonyCallback`, `NetworkCallback`, `BroadcastReceiver`, and `SensorEventListener` on pause/destroy.
5. **No undocumented-first intents or arbitrary shell execution.** Launch standard `android.provider.Settings.*` intents first and always validate via `PackageManager.resolveActivity()`. Testing Menu (`*#*#4636#*#*`) is best-effort optional. Never execute arbitrary shell commands or claim root is required.
6. **Honest technical disclaimers.**
   - Separate ICMP packet loss from HTTP request failures.
   - Label JWT decoding as **local decode only (NOT signature verification)**.
   - Label battery capacity estimates as **estimates (not factory-verified)**; never claim degradation from voltage alone.
   - Never promise real-time CPU% where SELinux/API restricts it.
   - Never claim ordinary SQLite is app-layer encrypted unless SQLCipher is verified active.
   - Exclude sensitive identifiers (SSID, BSSID, Public IP, Cell ID/CGI, GPS coordinates) by default in exported reports.
7. **Database source of truth.** Use `netpilot.db` via `src/infrastructure/database/` with `PRAGMA foreign_keys = ON`, `PRAGMA user_version` versioned migrations, prepared statements, transactions, batch inserts, pagination, and `PRAGMA integrity_check`. Never silently delete user-created `diagnostic_reports`. Default retention: **30 days** (`7 / 30 / 90 / 180 / Indefinite`).
8. **Design System (`heydamir/unslop` + `docs/upgrade.md` §20).**
   - Dark default (`#0B0F14` canvas, `#121923` surface, `#192331` elevated, `#4DA3FF` primary, `#22C55E` success, `#F59E0B` warning, `#EF4444` danger), plus Light and optional AMOLED themes.
   - **No ambient glow blobs, no dot-matrix/crosshair wallpaper, no rainbow purple/pink chrome, no glassmorphic bars, no `fontWeight: "900"` uppercase confetti, no text smaller than `11sp`.**
   - Fonts: `IBM Plex Sans` (UI) + `JetBrains Mono` (`tabular-nums` for metrics, IDs, IPs, hashes, timestamps, ADB commands).
   - Every diagnostic metric displays **value, unit, source, timestamp, and availability**.
   - Minimum `48×48dp` touch targets, TalkBack labels, font scaling, never color-only status.
9. **Modular architecture.** Keep `src/app/` screens thin. Separate `design-system/`, `features/*`, `infrastructure/`, and `shared/`. Do not create giant screen files (>350–400 lines without splitting).
10. **Quality gates & honesty.** Do not suppress TypeScript (`@ts-ignore`, `any` hacks) or Kotlin errors. Keep **Android Lint enabled** (do not re-introduce `withAndroidDisableLint.js`). Never claim a test, build, or hardware check passed unless actually executed and verified. Update `PROJECT_STATUS.md` after every stage milestone.

## Repository Layout

```text
src/
├── app/                     # Thin Expo Router screens (5 tabs + modals/routes)
├── design-system/           # Theme tokens, ThemeProvider, 14 required components + primitives
├── features/                # Feature modules (home, device, cellular, wifi, lan, speed, sensors,
│                            #   engineering, dev-tools, history, privacy, motion)
├── infrastructure/
│   ├── database/            # netpilot.db, versioned migrations, typed repos, retention, restore
│   ├── native/              # Typed wrappers over TurboModules (zero fake data)
│   ├── monitoring/          # Event-driven monitoring coordinator
│   └── storage/             # MMKV typed preferences store
└── shared/                  # Pure math, formatters, validators, redaction, error types
modules/                     # Pure React Native Kotlin TurboModules (Codegen)
plugins/                     # Expo config plugins (security, signing, ABI splits)
docs/                        # PRD, ARCHITECTURE, DATABASE, UI_UX, ADRs, etc.
maestro/                     # End-to-end Maestro flows (12 required flows)
```

## Verification Commands

- `yarn verify` — Full JS/TS/Kotlin static & test gate (`sync:manual:check`, `typecheck`, `lint:js`, `lint:kt`, `format:js:check`, `test`).
- `yarn android:debug` / `./gradlew assembleDebug` — Android debug APK compilation.
- `./gradlew testDebugUnitTest` — Kotlin JUnit unit tests.
- `./gradlew lintDebug` — Android Lint (must remain enabled).
- `yarn prebuild:clean` — Regenerate `/android` (never edit `/android` manually; put config changes in `app.json` or `plugins/`).

## Stage Checkpoint Protocol

Stages 1–7 execute with a **review checkpoint after every stage**: update `PROJECT_STATUS.md`, run all applicable checks, make a clean git commit for the stage, report exact results and honest limitations, and wait for review before starting the next stage.
