# Android Native Modules Specification

All local native modules under `modules/*` are authored as **pure React Native Kotlin TurboModules** using Codegen (`src/specs/Native*.ts` + `BaseReactPackage`). See [ADR-0001](ADR/0001-expo-shell-with-pure-turbomodules.md).

---

## Pure TurboModules (Active)

### 1. `modules/network-intent` (`@netpilot/network-intent` — Stage 1)
- **TurboModule name:** `NetPilotNetworkIntent`
- **Package:** `com.superhero.netpilot.intent`
- **Android APIs:** `android.provider.Settings.*`, `PackageManager.resolveActivity()`, `ClipboardManager`.
- **Manifest visibility:** Declares `<queries>` for `DIAL`/`tel:` and standard settings actions for Android 11+ visibility.
- **Safety:** Never launches undocumented OEM activities as primary path; always validates via `resolveActivity()` before `startActivity()`. `*#*#4636#*#*` is optional best-effort fallback only.
- **Tests:** `IntentCatalogTest` (Kotlin JUnit — 3/3 passing).

### 2. `modules/device-diagnostics` (`@netpilot/device-diagnostics` — Stage 2)
- **TurboModule name:** `NetPilotDeviceDiagnostics`
- **Package:** `com.superhero.netpilot.device`
- **Android APIs:**
  - `Build`, `Build.VERSION` (`SOC_MODEL`/`SOC_MANUFACTURER` guarded by API 31+, `SECURITY_PATCH`, `getRadioVersion()`, `SUPPORTED_ABIS`).
  - `ActivityManager.MemoryInfo` (total/available/threshold/lowMemory).
  - `StatFs` (internal data partition total/available bytes).
  - `WindowManager` / `Display` (`getRealMetrics`, `refreshRate`, `supportedModes`, `hdrCapabilities`).
  - `CameraManager` (`getCameraIdList`, `getCameraCharacteristics` — no `CAMERA` permission needed).
  - `PackageManager.systemAvailableFeatures` (deduplicated, sorted).
  - `PowerManager.currentThermalStatus` (guarded by API 29+).
  - `MediaDrm` Widevine `securityLevel` (safely released in `finally`).
  - `ACTION_BATTERY_CHANGED` sticky Intent + `BatteryManager` (`CURRENT_NOW`, `CURRENT_AVERAGE`, `CHARGE_COUNTER`, `ENERGY_COUNTER`, `EXTRA_CYCLE_COUNT` guarded by API 34+).
  - `/sys/devices/system/cpu/cpu*/cpufreq/*` (read-only; returns `null` when SELinux blocks).
  - Read-only root binary path indicator (never executes `su`, never required).
- **Formatting:** Uses `Locale.US` for JSON numeric formatting so European locales never emit decimal commas.
- **Disclaimers:** Does not promise real-time CPU%; battery capacity estimates are never presented as factory-verified; no voltage-only degradation claims.
- **Tests:** `DeviceMetricsMathTest` (Kotlin JUnit).

### 3. `modules/cellular-diagnostics` (`@netpilot/cellular-diagnostics` — Stage 3)
- **TurboModule name:** `NetPilotCellularDiagnostics`
- **Package:** `com.superhero.netpilot.cellular`
- **Android APIs:** `TelephonyManager`, `SubscriptionManager`, `ConnectivityManager`, `TrafficStats`, `TelephonyCallback` (API 31+) with `PhoneStateListener` fallback (API 26–30).
- **Key fixes & features:** Pure `CellularMath` helper (zero-framework JUnit-tested), fixes LTE↔NR cross-tech `SignalStrength` fallback contamination, fixes `n78`/`n77` band overlap, separates NR `SS-*` / `CSI-*` metrics, adds LTE `CQI`/`timingAdvance`/`bandwidthKhz`, `CellInfoCdma`, `cellTimestampMs`/`isStale`, and lifecycle-safe listener unregister on `stopSignalListener()` / `invalidate()`.
- **Tests:** `CellularMathTest` (Kotlin JUnit — 6/6 passing).

---

## Legacy Expo Modules (Scheduled for TurboModule Rewrite)

| Module | Current Bridge | Rewrite Stage |
| :--- | :--- | :--- |
| `modules/wifi-analyzer` | `expo-modules-core` | Stage 4 |
| `modules/lan-scanner` | `expo-modules-core` | Stage 4 |
| `modules/network-speed` | `expo-modules-core` | Stage 4 |

## Planned New Pure TurboModules

| Module | Target Stage | Key APIs |
| :--- | :--- | :--- |
| `modules/sensor-lab` | Stage 5 | `SensorManager`, `SensorEventListener` |
| `modules/network-monitor` | Stage 6 | `ConnectivityManager.NetworkCallback`, `TelephonyCallback`, WorkManager, opt-in FGS |
