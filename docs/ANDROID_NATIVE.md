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

### 4. `modules/wifi-analyzer` (`@netpilot/wifi-analyzer` — Stage 4)
- **TurboModule name:** `NetPilotWifiAnalyzer`
- **Package:** `com.superhero.netpilot.wifi`
- **Android APIs:** `ConnectivityManager` `TransportInfo` (API 31+ preferred), `WifiManager`, `ScanResult`.
- **Key features:** 2.4/5/6 GHz channel/band/width math (`WifiMath`), TX/RX link speeds, Wi-Fi 4–7 standard labels, explicit `checkSelfPermission` guards + library `AndroidManifest.xml`.
- **Tests:** `WifiMathTest` (Kotlin JUnit — 4/4 passing).

### 5. `modules/lan-scanner` (`@netpilot/lan-scanner` — Stage 4)
- **TurboModule name:** `NetPilotLanScanner`
- **Package:** `com.superhero.netpilot.lan`
- **Android APIs:** `ConnectivityManager`, `Socket`, `DatagramSocket`, `InetAddress`, `DeviceEventManagerModule`.
- **Key features:** Strict IPv4/host validation (`LanMath`), CIDR sweep, port scanner, ICMP vs TCP fallback ping separation (`icmpReceived`/`tcpFallbackReceived`), DNS benchmark, traceroute, Wake-on-LAN.
- **Tests:** `LanMathTest` (Kotlin JUnit — 5/5 passing) · Lint: `No issues found.`

### 6. `modules/network-speed` (`@netpilot/network-speed` — Stage 4)
- **TurboModule name:** `NetPilotNetworkSpeed`
- **Package:** `com.superhero.netpilot.speed`
- **Android APIs:** `OkHttpClient`, `ConnectivityManager`, `DeviceEventManagerModule`.
- **Key features:** Bounded HTTPS-only multi-stream tests (8 s / 250 MB phase caps, 32 KB / 16 KB buffers), Cloudflare headers restricted to Cloudflare hosts (`docs/SPEED_TEST.md`), idle HTTP HEAD ping/jitter and loaded latency probes.
- **Tests:** `SpeedMathTest` (Kotlin JUnit — 4/4 passing) · Lint: `0 errors, 2 warnings`.

### 7. `modules/sensor-lab` (`@netpilot/sensor-lab` — Stage 5)
- **TurboModule name:** `NetPilotSensorLab`
- **Package:** `com.superhero.netpilot.sensors`
- **Android APIs:** `SensorManager`, `SensorEventListener`, `HandlerThread`, `DeviceEventManagerModule`.
- **Key features:** Enumerates all device sensors with 11 featured sensors flagged (`SensorMath`), throttled ~10 Hz off-main-thread event streaming, automatic `unregisterListener` on `stopListening()` / `invalidate()`.
- **Tests:** `SensorMathTest` (Kotlin JUnit — 4/4 passing) · Lint: `No issues found.`

### 8. `modules/network-monitor` (`@netpilot/network-monitor` — Stage 6)
- **TurboModule name:** `NetPilotNetworkMonitor`
- **Package:** `com.superhero.netpilot.monitor`
- **Android APIs:** `ConnectivityManager.NetworkCallback`, `NetworkCapabilities`, `DeviceEventManagerModule`.
- **Key features:** Event-driven transport/VPN/validation/metered transition monitoring with pure `MonitorEventMath` (transition classification, bounded ring buffer) and automatic `unregisterNetworkCallback` on `stopMonitoring()` / `invalidate()`.
- **Tests:** `MonitorEventMathTest` (Kotlin JUnit — 2/2 passing) · Lint: `No issues found.`

---

## Legacy Expo Modules (Scheduled for TurboModule Rewrite)

*None — all 8 local modules under `modules/*` are now pure Kotlin React Native TurboModules.*

## Planned New Pure TurboModules

*None — all planned v2.0 TurboModules are implemented.*
