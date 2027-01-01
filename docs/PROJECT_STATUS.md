# NetPilot Project Status

> Updated after every milestone. Only executed and verified checks are marked passing. Hardware-dependent validations are explicitly marked pending when no physical device is attached.

**Branch:** `feat/netpilot-v2` (branched from `main` @ `v1.5.0` `89ed874`)  
**Current Stage:** **Stage 7 — Hardening** (**Complete — v2.0.0 Hardening Checkpoint**)  
**App ID:** `com.superhero.netpilot` (`version 2.0.0`, `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`)  
**Environment:** Node `v22.22.3`, OpenJDK `17.0.21.1`, Android SDK `34–37.0`, Build Tools `37.0.0`, Gradle `9.4.1`, Kotlin `2.2.10`, no ADB device attached, Maestro not installed.

---

## Completed Features (Stage 7 — Hardening)

- **Hardening Documentation Suite (`docs/`):**
  - Expanded `docs/SECURITY.md` with NetPilot `v2.0.0` local-only, backup/cleartext, Zod import caps, redaction-by-default, and honest encryption/JWT disclaimers.
  - Added `docs/PERFORMANCE.md` (threading model, streaming/memory/retention budgets, zero-idle-CPU rAF needle damping).
  - Added `docs/COMPATIBILITY.md` (Android API 26–37 matrix, OEM dial code & standby SIM 2 caveats, SELinux CPU notes).
  - Added `docs/PERMISSIONS.md` (runtime permissions, graceful degradation, explicit non-goals).
  - Added `docs/TESTING.md` (all JS/Jest/Kotlin JUnit/Lint/Maestro suites + physical hardware checklist).
  - Added `docs/MONITORING.md` (`NetPilotNetworkMonitor` event-driven architecture and honest foreground-only scope).
  - Added `docs/BUILD_RELEASE.md` (debug vs release side-by-side variants, ABI splits, RN 0.88 CMake workaround, pre-release checklist).
- **12 Maestro End-to-End Flows (`maestro/01_*.yaml` through `12_*.yaml`):**
  - Covers launch & 5-tab bar, Home overview & Radio info, Network sub-tabs, Speed Test panel, Device sub-tabs, Sensor Lab, simplified Tools tab, Developer Toolbox, ADB Guide, GPS Speedometer, History & Report Builder, and Settings/Themes. *(Execution pending Maestro CLI + physical device.)*
- **Post-Stage 6 Polish Included on Branch:**
  - `d00c008` — Fixed `SignalGauge` bottom bezel overflow touching `Start test` and switched to 1 Gbps (`1000 Mbps`) non-linear scale.
  - `ef9d18b` — Upgraded `SignalGauge` with tapered polygon needle, full 9-point scale (`0·5·10·25·50·100·250·500·1G`), smooth `rAF` damping, non-overlapping status text, and removed live graph during tests.
  - `c07439f` — Simplified `Tools` tab into compact grouped lists with collapsible `Notes` and `Diagnostic dial codes` (zero lost content).
- **Static Hygiene & Accessibility Check:**
  - `0` `@ts-ignore`, `@ts-expect-error`, `TODO:`, or `FIXME:` markers across `src/` and `modules/`.
  - All active `unslop` screens enforce `>= 11sp` text floor (only legacy unused `src/features/speed/components/Speedometer.tsx` still contains `fontSize: 8.5`).

## Completed Features (Stage 6 — Monitoring, History & Reporting)

- **Pure Kotlin TurboModule `modules/network-monitor` (`@netpilot/network-monitor`, `NetPilotNetworkMonitor`):**
  - Event-driven `ConnectivityManager.NetworkCallback` monitor tracking transport changes (`wifi`, `cellular`, `ethernet`, `vpn`, `other`, `none`), capability changes, validation, and metered state.
  - Pure JVM-testable `MonitorEventMath.kt` (`classifyTransition` with VPN combinations, `appendBounded` ring buffer) + `MonitorEventMathTest` (**2/2 passing**).
  - Emits live `onNetworkTransition` events via `DeviceEventManagerModule` and cleanly unregisters `NetworkCallback` on `stopMonitoring()` / `invalidate()`.
  - Android Lint: **`No issues found.`** (0 errors, 0 warnings).
  - **All 8 local native modules under `modules/*` are now pure Kotlin React Native TurboModules via Codegen.**
- **Monitoring Coordinator (`src/infrastructure/monitoring/monitoringCoordinator.ts`):**
  - Typed wrapper bridging `NetPilotNetworkMonitor` events into the app lifecycle with safe start/stop/unsubscribe handling.
- **Diagnostic Report Builder (`src/features/history/reportBuilder.ts`):**
  - Generates **JSON**, **CSV**, and **printable HTML** diagnostic reports with **redaction ON by default** (strips SSID, BSSID, Public IP, Cell ID/CGI, GPS coordinates).
  - Covered by Jest suite `src/features/history/__tests__/reportBuilder.test.ts` (**2/2 passing**).
- **Upgraded History Tab (`src/app/(tabs)/history.tsx`):**
  - Live `NetworkCallback` event log, speed test & trip history counts, and interactive Diagnostic Report Builder (format selector, preview, redaction toggle, Share).
- **UI Refinements:**
  - Upgraded `SignalGauge` (`src/design-system/components/Charts.tsx`) to a precision matte instrument (outer bezel, inner hairline arc, 25 calibrated ticks with active highlighting, 5 numeric scale labels, sweep needle + center pivot).
  - Replaced native `Alert.alert` on the Home Radio info `Info` icon (`src/app/(tabs)/index.tsx`) with a theme-aware custom matte `<Modal>` (Dark/AMOLED/Light, tap-outside dismiss, `Close` & `Open now`).

## Completed Features (Stage 5 — Sensors & Developer Utilities)

- **Pure Kotlin TurboModule `modules/sensor-lab` (`@netpilot/sensor-lab`, `NetPilotSensorLab`):**
  - Enumerates all `SensorManager` sensors with the **11 featured sensors** flagged via pure `SensorMath.kt`.
  - Streams live sensor events on a dedicated `HandlerThread` (throttled to ~10 Hz to avoid UI/bridge jank) with clean `unregisterListener` on `stopListening()` / `invalidate()`.
  - `SensorMathTest` (Kotlin JUnit — **4/4 passing**) · Android Lint: **`No issues found.`**
- **Device → Sensors UI (`src/features/sensors/components/SensorsPanel.tsx` + `src/app/(tabs)/device.tsx`):**
  - Featured / Show all toggle, live X/Y/Z/magnitude readout card, rolling `SignalGraph`, Pause / Resume / Reset controls, and automatic unregister on unmount.
- **20 Offline Developer Toolbox Utilities (`src/features/dev-tools/toolsEngine.ts` + `src/app/dev-tools.tsx`):**
  - JSON formatter, Base64 encode/decode, URL encode/decode, JWT decoder (**local decode only — NOT signature verification**), UUID v4 generator, pure JS SHA-256, Regex tester, Epoch ↔ ISO, IPv4 CIDR calculator, Subnet mask ↔ prefix, Number base converter, Color Hex ↔ RGB, Query string parser, Case/slug converter, Byte/bitrate converter, Password entropy estimator, HTTP status reference, and Text diff summary.
  - Covered by Jest suite `src/features/dev-tools/__tests__/devTools.test.ts` (**4/4 passing**).
- **Advanced Access & ADB Guide (`src/app/adb-guide.tsx`):**
  - Privilege boundary table (zero arbitrary shell execution, root never required), copyable read-only `dumpsys` commands, and strict Zod-validated importer (100 KB safety cap).
- **UI & Theme Polish (between Stages 4–5):**
  - WCAG AA (`>= 4.5:1`) contrast audit verified across all 42 pairs in Dark, AMOLED, and Light (`c077d66`), plus `Switch` track/thumb tokens and `SectionHeader` overflow fix (`810adbc`).
  - Compacted Home (`fb542cd`, `a0accb9`), Network (`85dada5`, `7419813`), and Device (`3b8e9f9`, `c7820de`, `ab3d502`) cards with zero dropped fields.

## Completed Features (Stage 4 — Wi-Fi & Internet)

- **Zero remaining legacy `expo-modules-core` local modules.** All 6 local modules under `modules/*` are now pure Kotlin React Native TurboModules via Codegen (`BaseReactPackage` + `Native*Spec.ts`).
- **`modules/wifi-analyzer` (`@netpilot/wifi-analyzer`, `NetPilotWifiAnalyzer`):**
  - API 31+ `ConnectivityManager` `TransportInfo` preferred path for connected `WifiInfo` (falls back to `WifiManager.connectionInfo` on API 26–30).
  - Pure JVM-testable `WifiMath.kt` (2.4/5/6 GHz channels, bands, widths incl. 320 MHz, SSID cleanup) + `WifiMathTest` (4/4 passing).
  - Adds `bandLabel`, `wifiStandard`, `txLinkSpeedMbps`, `rxLinkSpeedMbps`, `source`, and explicit `checkSelfPermission` guards + library `AndroidManifest.xml`.
- **`modules/lan-scanner` (`@netpilot/lan-scanner`, `NetPilotLanScanner`):**
  - Pure JVM-testable `LanMath.kt` (strict IPv4/host validation, ICMP RTT parser, jitter/loss math, MAC sanitizer) + `LanMathTest` (5/5 passing).
  - Separates `icmpReceived`/`icmpLossPercent` from `tcpFallbackReceived` so ICMP packet loss is never conflated with TCP/HTTP reachability.
  - Preserves live event streaming (`onDeviceFound`, `onScanProgress`, `onScanFinished`) via `DeviceEventManagerModule`.
- **`modules/network-speed` (`@netpilot/network-speed`, `NetPilotNetworkSpeed`):**
  - Pure JVM-testable `SpeedMath.kt` (throughput, jitter, Cloudflare host check, budget guards) + `SpeedMathTest` (4/4 passing).
  - Enforces explicit safety caps: **8 s** max per phase, **250 MB** max per phase, **32 KB / 16 KB** streaming buffers, **HTTPS only**, Cloudflare headers attached only on Cloudflare hosts.
  - Documented endpoint policy and honest disclaimers in `docs/SPEED_TEST.md`.
- **Network Tab (`src/app/(tabs)/network.tsx`):** Updated Wi-Fi, LAN, and Speed tabs to surface new TurboModule metadata (`wifiStandard`, `bandLabel`, TX/RX speeds, `source`, IPv6, VPN/metered, and speed-test safety caps) and fixed LAN shortcut gating (`isNativeLanSupported`).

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

- None (all Stages 1–7 complete on `feat/netpilot-v2`).

## Planned / Pending Stages

- **Post-v2.0 Roadmap:** `v2.1` Wi-Fi heatmap/floorplan mapper · `v2.2` PCAPdroid-style local VPN packet capture.

## Blocked / Pending External Validation

- Physical Android device (LTE/5G dual-SIM, Wi-Fi 6/6E/7, sensors, battery current/temp) is **not attached** in this environment; runtime launch & modem checks are pending.
- **Maestro CLI** is **not installed** in this environment (12 E2E flows will be authored in Stage 7; execution pending).

## Tests Executed (Stage 6)

- `yarn verify` — **PASSED** (exit 0):
  - `yarn docs:sync` drift check, `tsc --noEmit` (0 errors), `eslint src` (0 errors), `ktlint` (0 errors), `prettier --check` clean
  - `node --test src/utils/__tests__/*.test.ts` — **26/26 passed** (13 suites)
  - `jest` + RNTL v14 — **23/23 passed** (6 suites: `database`, `components`, `device`, `cellular`, `devTools`, `reportBuilder`)
- `:netpilot_network-monitor:testDebugUnitTest` (Kotlin JUnit) — **2/2 passed** (`MonitorEventMathTest`)
- `:netpilot_network-monitor:lintDebug` (Android Lint) — **`No issues found.`** (0 errors, 0 warnings)
- Previous stages: `IntentCatalogTest` **4/4**, `DeviceMetricsMathTest` **3/3**, `CellularMathTest` **6/6**, `WifiMathTest` **4/4**, `LanMathTest` **5/5**, `SpeedMathTest` **4/4**, `SensorMathTest` **4/4**.

## Build Results (Stage 3)

- `yarn prebuild` — **PASSED** (`com.superhero.netpilot` release / `com.superhero.netpilot.dev` debug, `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`).
- `./gradlew --no-daemon --console=plain -Pkotlin.compiler.execution.strategy=in-process :react-native-worklets:generateCodegenArtifactsFromSchema :app:assembleDebug` — **BUILD SUCCESSFUL in 6m 9s** (519 tasks; `@netpilot/cellular-diagnostics` autolinked as TurboModule).
  - *Build note:* On a completely clean prebuild, `react-native-worklets:generateCodegenArtifactsFromSchema` had to be run ahead of `configureCMakeDebug` due to an RN `0.88` task-ordering race.

## Known Limitations

- Standalone legacy panel `motion.tsx` (GPS Speedometer) still uses the older dark slate NativeWind styling, and unused legacy `src/features/speed/components/Speedometer.tsx` retains an `8.5` micro label. `wifi-panel.tsx` and `speed-panel.tsx` are migrated to the matte `unslop` design system.
- `:netpilot_wifi-analyzer:lintDebug` reported 1 `CoarseLocation` library manifest hint (host app declares both `ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION`).
- `:netpilot_cellular-diagnostics:lintDebug` has `0` `MissingPermission` errors; remaining `[NewApi]` findings cover API 28/29 telephony APIs (`CellInfoNr`, `mccString`/`mncString`, `getCellSignalStrengths`) under `minSdk 26`.
- Ordinary SQLite (`netpilot.db`) uses Android OS FBE rather than app-layer SQLCipher encryption (`docs/ADR/0008-sqlcipher-keystore-evaluation.md`).
- Background monitoring (`WorkManager` / opt-in foreground service) and one-time legacy `network_history` → `speed_test_results` migration copy remain optional post-v2.0 items.
- App launch / live rendering, physical hardware validation, and Maestro E2E execution were **not** run in this environment (no Android device or Maestro CLI attached).

## Next Recommended Task

Attach a physical Android device to run the hardware checklist in `docs/TESTING.md` and `maestro test maestro/`, then tag/merge `v2.0.0`.
