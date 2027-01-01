# NetPilot Project Status

> Updated after every milestone. Only executed and verified checks are marked passing. Hardware-dependent validations are explicitly marked pending when no physical device is attached.

**Branch:** `feat/netpilot-v2` (branched from `main` @ `v1.5.0` `89ed874`)  
**Current Stage:** **Stage 3 — Cellular** (**Complete — Awaiting Stage 3 Review Checkpoint**)  
**App ID:** `com.superhero.netpilot` (`version 2.0.0`, `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`)  
**Environment:** Node `v22.22.3`, OpenJDK `17.0.21.1`, Android SDK `34–37.0`, Build Tools `37.0.0`, Gradle `9.4.1`, Kotlin `2.2.10`, no ADB device attached, Maestro not installed.

---

## Completed Features (Stage 3 — Cellular)

- **Pure Kotlin TurboModule `modules/cellular-diagnostics` (`@netpilot/cellular-diagnostics`):**
  - Removed `expo-module.config.json` and `expo-modules-core` dependency; replaced with Codegen spec (`src/specs/NativeCellularDiagnostics.ts`), `BaseReactPackage` (`CellularDiagnosticsPackage.kt`), `CellularMath.kt`, `CellularSignalHelper.kt`, `NetworkDetailsMapper.kt`, and `CellularDiagnosticsModule.kt` (`NetPilotCellularDiagnostics`).
  - Added event-driven `TelephonyCallback` (API 31+) with `PhoneStateListener` fallback (API 26–30) on a single-thread executor, unregistered cleanly on `stopSignalListener()` and `invalidate()`.
  - Fixed LTE↔NR cross-technology contamination in `applySignalStrengthFallback` via `CellularMath.shouldApplyFallback(resolvedRadioTech, strengthRadioTech)`.
  - Fixed NR band lookup overlap where `n77` (`620000..680000`) shadowed `n78` (`620000..653333`) in `CellularMath.getNrBand`.
  - Added per-SIM fields: `subscriptionId`, `voiceNetworkType`, `dataState`, `isRoaming`, `mcc`, `mnc`, `plmn`, LTE `cqi`/`timingAdvance`/`bandwidthKhz`, separated NR `ssRsrp`/`ssRsrq`/`ssSinr` and `csiRsrp`/`csiRsrq`/`csiSinr`, `CellInfoCdma`, `cellTimestampMs`, `isStale`, and `signalSource`.
  - Zero-mock typed wrapper (`src/infrastructure/native/cellularDiagnostics.ts`) returning `NativeResult<T>`.
- **Modular Cellular UI & Cross-Screen Design Consistency:**
  - Built `src/features/cellular/` (`cellularFormatters.ts`, `CompactSimCard.tsx`, `NeighborCellsPanel.tsx`, `CellularPanel.tsx`) and wired `src/app/(tabs)/network.tsx`.
  - Compact dual-SIM cards keep both SIMs visible without scrolling; tapping expands full RF, LTE `CQI`/`TA`/`bandwidth`, NR `SS-*`/`CSI-*`, PLMN, source, and cell age details.
  - Added 3GPP-aligned LTE/5G NR RSRP vs legacy RSSI vs Wi-Fi RSSI thresholds on Home (`3f183ca`) and Cellular.
  - Redesigned Home 2×2 vitals cards to prevent narrow-screen truncation (`92a229f`) and restored best-effort `Radio info` shortcut card on Home (`e67ce4a`).
  - Added best-effort **Diagnostic dial codes** reference section (`tel:` dialer prefill only, OEM-dependent) to `src/app/(tabs)/tools.tsx`.
  - Migrated remaining legacy core screens (`settings.tsx`, `about.tsx`, `manual.tsx`, `MarkdownViewer.tsx`) to the matte `unslop` design system (`useTheme()`, zero glow blobs, Light/Dark/AMOLED support).

## Completed Features (Stage 2 — Device Information)

- **Pure Kotlin TurboModule `modules/device-diagnostics` (`@netpilot/device-diagnostics`):**
  - Codegen spec (`src/specs/NativeDeviceDiagnostics.ts`), `BaseReactPackage`, `DeviceMetricsMath.kt`, `DeviceDiagnosticsModule.kt` (`Locale.US` numeric formatting).
  - Hardware & System: `Build`, `SOC_MODEL`/`SOC_MANUFACTURER` (API 31+), `SECURITY_PATCH`, `getRadioVersion()`, kernel version, `SUPPORTED_ABIS`, logical cores, read-only CPU freqs (returns `null` when SELinux blocks; never promises real-time CPU%), `ActivityManager.MemoryInfo`, `StatFs`, `Display` (`getRealMetrics`, refresh rates, HDR), `CameraManager` characteristics (no camera permission needed), `PackageManager.systemAvailableFeatures`, `PowerManager.currentThermalStatus` (API 29+), `MediaDrm` Widevine level, read-only root binary path indicator.
  - Battery: `ACTION_BATTERY_CHANGED` sticky Intent + `BatteryManager` (level, status, plugged, health, technology, voltage mV, temp °C, `CURRENT_NOW`, `CURRENT_AVERAGE`, `CHARGE_COUNTER`, `ENERGY_COUNTER`, `EXTRA_CYCLE_COUNT` on API 34+, `isPowerSaveMode`).
  - Zero-mock typed wrapper (`src/infrastructure/native/deviceDiagnostics.ts`) returning `NativeResult<T>`.
- **Modular `Device` Tab UI (`src/features/device/` + thin `src/app/(tabs)/device.tsx`):**
  - `HardwarePanel`, `BatteryPanel`, `SystemPanel` (with searchable hardware features filter), `useDeviceViewModel`, `deviceFormatters` (unsigned power magnitude `V × I`).
  - Honest disclaimers embedded for SELinux CPU% restrictions and battery capacity estimates (not factory-verified; no voltage-only degradation claims).
- **Android Debug Variant & Signing Fix:**
  - `plugins/withAndroidDebugVariant.js` isolates debug builds as `com.superhero.netpilot.dev` (`2.0.0-dev`, launcher label **`NetPilot Dev`**) alongside production `com.superhero.netpilot`.
  - Fixed `plugins/withAndroidSigning.js` regex scoping so `debug` uses `signingConfigs.debug` and `release` uses `signingConfigs.release`.
- **Docs:** Added `docs/ANDROID_NATIVE.md`; moved `PROJECT_STATUS.md` to `docs/PROJECT_STATUS.md`; expanded `README.md`.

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

- None (paused at Stage 3 review checkpoint).

## Planned / Pending Stages

- **Stage 4 — Wi-Fi & Internet:** Rewrite `wifi-analyzer` (`TransportInfo`, 2.4/5/6 GHz overlapping spectrum, mesh grouping), `lan-scanner`, `network-speed` (duration, payload, memory caps, data estimate, TCP/HTTPS, IPv4/v6, Cloudflare usage policy).
- **Stage 5 — Sensors & Developer Utilities:** `sensor-lab` TurboModule (11 featured sensors + catalog + oscilloscope + opt-in recording) + all 20 isolated Developer Toolbox tools + `Advanced Access & ADB` importer + unslopped `GPS Speedometer`.
- **Stage 6 — Monitoring, History & Reporting:** `network-monitor` TurboModule (event-driven + WorkManager + opt-in FGS), legacy `network_history` → `speed_test_results` migration copy, full `Home` & `History`, `Diagnostic Report Builder` (`JSON`, `CSV`, `PDF`), full `Privacy centre`.
- **Stage 7 — Hardening:** Security & Performance reviews (`docs/PERFORMANCE.md`), Compatibility matrix (`docs/COMPATIBILITY.md`), Accessibility audit, 12 Maestro E2E flows, synced `USER_MANUAL.md`, release APK build.
- **Post-v2.0 Roadmap:** `v2.1` Wi-Fi heatmap/floorplan mapper · `v2.2` PCAPdroid-style local VPN packet capture.

## Blocked / Pending External Validation

- Physical Android device (LTE/5G dual-SIM, Wi-Fi 6/6E/7, sensors, battery current/temp) is **not attached** in this environment; runtime launch & modem checks are pending.
- **Maestro CLI** is **not installed** in this environment (12 E2E flows will be authored in Stage 7; execution pending).

## Tests Executed (Stage 3)

- `yarn verify` — **PASSED** (exit 0):
  - `yarn docs:sync` drift check, `tsc --noEmit` (0 errors), `eslint src` (0 errors), `ktlint` (0 errors), `prettier --check` clean
  - `node --test src/utils/__tests__/*.test.ts` — **26/26 passed** (13 suites)
  - `jest` + RNTL v14 — **17/17 passed** (4 suites: `database.test.ts`, `components.test.tsx`, `device.test.tsx`, `cellular.test.tsx`)
- `:netpilot_cellular-diagnostics:testDebugUnitTest` (Kotlin JUnit) — **6/6 passed** (`CellularMathTest`)
- `:netpilot_cellular-diagnostics:lintDebug` (Android Lint) — **0 `MissingPermission` errors** (cleared via library `AndroidManifest.xml` + explicit `checkSelfPermission` runtime guards). Remaining lint items are `[NewApi]` checks on API 28/29 telephony helpers (`CellInfoNr`, `mccString`/`mncString`, `getCellSignalStrengths`) for `minSdk 26`.
- `:netpilot_network-intent:testDebugUnitTest` — **4/4 passed** (`IntentCatalogTest`, incl. `launchDiagnosticCode` target lookup)
- `:netpilot_network-intent:lintDebug` — Task succeeded (`0 errors, 1 warning`)
- `:netpilot_device-diagnostics:testDebugUnitTest` (Stage 2) — **3/3 passed** (`DeviceMetricsMathTest`)
- `:netpilot_device-diagnostics:lintDebug` (Stage 2) — **`No issues found.`** (0 errors, 0 warnings)
- `:netpilot_network-intent:testDebugUnitTest` (Stage 1) — **3/3 passed** (`IntentCatalogTest`)
- `:netpilot_network-intent:lintDebug` (Stage 1) — `0 errors, 1 warning`
- `:app:lintDebug` (Stage 1) — `0 errors, 64 warnings`

## Build Results (Stage 3)

- `yarn prebuild` — **PASSED** (`com.superhero.netpilot` release / `com.superhero.netpilot.dev` debug, `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`).
- `./gradlew --no-daemon --console=plain -Pkotlin.compiler.execution.strategy=in-process :react-native-worklets:generateCodegenArtifactsFromSchema :app:assembleDebug` — **BUILD SUCCESSFUL in 6m 9s** (519 tasks; `@netpilot/cellular-diagnostics` autolinked as TurboModule).
  - *Build note:* On a completely clean prebuild, `react-native-worklets:generateCodegenArtifactsFromSchema` had to be run ahead of `configureCMakeDebug` due to an RN `0.88` task-ordering race.

## Known Limitations

- Legacy modules (`wifi-analyzer`, `lan-scanner`, `network-speed`) still use `expo-modules-core` until Stage 4 rewrites them as pure TurboModules.
- Legacy panels (`motion.tsx`, `wifi-panel.tsx`, `speed-panel.tsx`) are scheduled for unslop migration in Stages 4–5.
- `:netpilot_cellular-diagnostics:lintDebug` has `0` `MissingPermission` errors; remaining `[NewApi]` findings cover API 28/29 telephony APIs (`CellInfoNr`, `mccString`/`mncString`, `getCellSignalStrengths`) under `minSdk 26`.
- Ordinary SQLite (`netpilot.db`) uses Android OS FBE rather than app-layer SQLCipher encryption (`docs/ADR/0008-sqlcipher-keystore-evaluation.md`).
- Legacy `network_history` → `speed_test_results` one-time migration copy will be added in Stage 6 when the full `History` tab replaces legacy `speed-panel.tsx`.
- App launch / live rendering and physical hardware validation (dual-SIM RF, NR SA/NSA, neighbor cells, dial codes) were **not** executed (no Android device attached).

## Next Recommended Task

Review Stage 3 — Cellular checkpoint, then proceed to **Stage 4 — Wi-Fi & Internet** (pure TurboModule rewrites of `wifi-analyzer`, `lan-scanner`, and `network-speed`, plus unslopping `wifi-panel.tsx` and `speed-panel.tsx`).
