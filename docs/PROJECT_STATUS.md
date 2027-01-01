# NetPilot Project Status

> Updated after every milestone. Only executed and verified checks are marked passing. Hardware-dependent validations are explicitly marked pending when no physical device is attached.

**Branch:** `feat/netpilot-v2` (branched from `main` @ `v1.5.0` `89ed874`)  
**Current Stage:** **Stage 1 — Foundation** (**Complete — Awaiting Stage 1 Review Checkpoint**)  
**App ID:** `com.superhero.netpilot` (`version 2.0.0`, `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`)  
**Environment:** Node `v22.22.3`, OpenJDK `17.0.21.1`, Android SDK `34–37.0`, Build Tools `37.0.0`, Gradle `9.4.1`, Kotlin `2.2.10`, no ADB device attached, Maestro not installed.

---

## Completed Features (Stage 1 — Foundation)

- **Core Documentation & ADRs:**
  - `AGENTS.md`, `docs/PROJECT_STATUS.md`, `docs/PRD.md` (with full Requirements Traceability Matrix), `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/UI_UX.md`.
  - `docs/ADR/0001` through `0008` (Expo shell + pure TurboModules, SQLite versioned migrations, unslop + Section 20 palette, zero-mock policy, preserving GPS Speedometer under Tools, ADB import-only/no-shell, phased `v2.1` heatmap / `v2.2` PCAP, SQLCipher/Keystore honest evaluation).
- **Identity, SDK & Lint Baseline:**
  - Preserved `NetPilot` branding (`com.superhero.netpilot`, scheme `netpilot`, `netpilot.db`) per user instruction; bumped `version` to `2.0.0` and `minSdkVersion` to `26` (Android 8.0+).
  - Removed `plugins/withAndroidDisableLint.js` so Android Lint runs again.
  - Added `expo-font`, `@expo-google-fonts/ibm-plex-sans`, `@expo-google-fonts/jetbrains-mono`, `zod`, `jest`, `jest-expo`, `@react-native/jest-preset`, `@testing-library/react-native`, `test-renderer`.
- **Pure React Native TurboModule Codegen Spike:**
  - Rewrote `modules/network-intent` (`@netpilot/network-intent`) from `expo-modules-core` to a pure Kotlin TurboModule (`src/specs/NativeNetworkIntent.ts`, `BaseReactPackage`, `IntentCatalog`, `AndroidManifest.xml` `<queries>`).
  - Enforces standard `android.settings.*` actions first with `resolveActivity()` capability checks and keeps `*#*#4636#*#*` strictly best-effort fallback.
  - Verified Codegen generates `NativeNetworkIntentSpec.java` (`NAME = "NetPilotNetworkIntent"`) cleanly alongside Expo SDK 58 autolinking.
- **Zero-Mock Production Cleanup:**
  - Removed hardcoded mock fallbacks from `modules/cellular-diagnostics/index.ts`, `modules/wifi-analyzer/index.ts`, `modules/lan-scanner/index.ts`, and `src/database/speedHistoryRepo.ts` (`ADR-0004`).
- **Design System (`src/design-system/`) & Unslop 5-Tab Shell:**
  - Implemented Section 20 Dark palette (`#0B0F14` / `#121923` / `#192331` / `#4DA3FF` / `#22C55E` / `#F59E0B` / `#EF4444` / `#F1F5F9` / `#94A3B8`) + Light & AMOLED variants, `IBM Plex Sans` + `JetBrains Mono`, 4dp grid, `11sp` floor.
  - Built all **14 named reusable components** (`MetricCard`, `SignalGauge`, `SignalGraph`, `StatusBadge`, `NetworkTechnologyBadge`, `DeviceInfoCard`, `PermissionCard`, `EmptyState`, `ErrorState`, `LoadingState`, `DataTable`, `SectionHeader`, `HistoryChart`, `SettingsShortcutCard`) + `ScreenShell`, `SegmentedControl`, `KeyValueRow`, `CodeBlock`.
  - Replaced `AppBackground.tsx` ambient blobs & dot-matrix wallpaper with a flat matte `bgCanvas`.
  - Implemented 5-tab shell (`Home`, `Network`, `Device`, `Tools`, `History`) + header `Settings` + `Privacy centre`; moved legacy `wifi.tsx`, `speed.tsx`, `motion.tsx` to stack routes (`/wifi-panel`, `/speed-panel`, `/motion`).
- **Unified `netpilot.db` Layer (`src/infrastructure/database/`):**
  - Versioned `PRAGMA user_version` migrations with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` creating all **10 required tables + 4 supporting tables** (14 total).
  - Default **30-day** retention policy (`7 / 30 / 90 / 180 / Indefinite`), strictly preserving `diagnostic_reports` and `app_settings`.
  - `PRAGMA integrity_check` helper + Zod backup/restore validator (10 MB size limit).

## In-Progress Features

- None (paused at Stage 1 review checkpoint).

## Planned / Pending Stages

- **Stage 2 — Device Information:** `device-diagnostics` pure Kotlin TurboModule (hardware, system, display, Camera2, codecs, thermal, DRM, battery, honest disclaimers).
- **Stage 3 — Cellular:** Rewrite `cellular-diagnostics` as pure TurboModule (`TelephonyCallback`, `ServiceState`, `CellInfoCdma`, fix LTE/NR fallback bug, CQI/TA/BW, dual-SIM, neighbors) + Radio & Engineering Centre matrix UI.
- **Stage 4 — Wi-Fi & Internet:** Rewrite `wifi-analyzer` (`TransportInfo`, 2.4/5/6 GHz overlapping spectrum, mesh grouping), `lan-scanner`, `network-speed` (duration, payload, memory caps, data estimate, TCP/HTTPS, IPv4/v6, Cloudflare usage policy).
- **Stage 5 — Sensors & Developer Utilities:** `sensor-lab` TurboModule (11 featured sensors + catalog + oscilloscope + opt-in recording) + all 20 isolated Developer Toolbox tools + `Advanced Access & ADB` importer + unslopped `GPS Speedometer`.
- **Stage 6 — Monitoring, History & Reporting:** `network-monitor` TurboModule (event-driven + WorkManager + opt-in FGS), legacy `network_history` → `speed_test_results` migration copy, full `Home` & `History`, `Diagnostic Report Builder` (`JSON`, `CSV`, `PDF`), full `Privacy centre`.
- **Stage 7 — Hardening:** Security & Performance reviews (`docs/PERFORMANCE.md`), Compatibility matrix (`docs/COMPATIBILITY.md`), Accessibility audit, 12 Maestro E2E flows, synced `USER_MANUAL.md`, release APK build.
- **Post-v2.0 Roadmap:** `v2.1` Wi-Fi heatmap/floorplan mapper · `v2.2` PCAPdroid-style local VPN packet capture.

## Blocked / Pending External Validation

- Physical Android device (LTE/5G dual-SIM, Wi-Fi 6/6E/7, sensors, battery current/temp) is **not attached** in this environment; runtime launch & modem checks are pending.
- **Maestro CLI** is **not installed** in this environment (12 E2E flows will be authored in Stage 7; execution pending).

## Tests Executed (Stage 1)

- `yarn verify` — **PASSED** (exit 0):
  - `yarn sync:manual:check` — PASSED
  - `yarn typecheck` (`tsc --noEmit`) — PASSED (0 errors)
  - `yarn lint:js` (`eslint src`) — PASSED (0 errors)
  - `yarn lint:kt` (`ktlint`) — PASSED (0 errors)
  - `yarn format:js:check` (`prettier --check`) — PASSED
  - `yarn test:utils` (`node --test src/utils/__tests__/*.test.ts`) — **26/26 passed** (13 suites)
  - `yarn test` (`jest` + RNTL v14) — **10/10 passed** (2 suites: `database.test.ts`, `components.test.tsx`)
- `:netpilot_network-intent:testDebugUnitTest` (Kotlin JUnit) — **3/3 passed** (`IntentCatalogTest`, 0 skipped, 0 failures)
- `:netpilot_network-intent:lintDebug` (Android Lint) — **PASSED** (`0 errors, 1 warning`)
- `:app:lintDebug` (Android Lint) — **PASSED** (`0 errors, 64 warnings`)

## Build Results (Stage 1)

- `npx expo prebuild --platform android --no-install --clean` — **PASSED** (`com.superhero.netpilot`, `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`).
- `./gradlew --no-daemon --console=plain -Pkotlin.compiler.execution.strategy=in-process :netpilot_network-intent:testDebugUnitTest :netpilot_network-intent:lintDebug :app:assembleDebug :app:lintDebug` — **BUILD SUCCESSFUL in 6m 19s**.
  - Produced debug APKs in `android/app/build/outputs/apk/debug/`: `app-arm64-v8a-debug.apk` (82M), `app-armeabi-v7a-debug.apk` (46M), `app-universal-debug.apk` (184M).

## Known Limitations

- Legacy modules (`cellular-diagnostics`, `wifi-analyzer`, `lan-scanner`, `network-speed`) still use `expo-modules-core` until Stages 3–4 rewrite them as pure TurboModules.
- Ordinary SQLite (`netpilot.db`) uses Android OS FBE rather than app-layer SQLCipher encryption (`docs/ADR/0008-sqlcipher-keystore-evaluation.md`).
- Legacy `network_history` → `speed_test_results` one-time migration copy will be added in Stage 6 when the full `History` tab replaces legacy `speed-panel.tsx`.
- App launch / live rendering on an Android emulator or physical device was **not** executed in Stage 1 (no device attached).

## Next Recommended Task

Review Stage 1 Foundation checkpoint, then proceed to **Stage 2 — Device Information** (`device-diagnostics` pure Kotlin TurboModule + Hardware, Battery, and System screens).
