# NetPilot Architecture (`v2.0.0`)

NetPilot (`com.superhero.netpilot`) is a local-only, ad-free Android device and network diagnostics suite built on an **Expo SDK 58 prebuild shell** (`expo-router`, `expo-sqlite`, `expo-location`, config plugins) with **8 pure React Native Kotlin TurboModules via Codegen**.

Decision records live in [`docs/ADR/`](ADR/).

---

## 1. Repository Layering

```text
src/
├── app/                     # Thin Expo Router routes (5 tabs + stack/modal screens)
├── design-system/           # Tokens, ThemeProvider (Dark/AMOLED/Light), 14+ components
├── features/                # Feature ViewModels, math, and panels
│   ├── cellular/            # Dual-SIM cards, formatters, neighbor cells
│   ├── dashboard/           # Home telemetry snapshot & link cards
│   ├── dev-tools/           # 20 isolated offline developer utilities
│   ├── device/              # Hardware, Battery, System panels & ViewModel
│   ├── history/             # Diagnostic Report Builder (JSON / CSV / HTML)
│   ├── motion/              # GPS Speedometer, Reanimated MotionGauge, background tracker
│   ├── sensors/             # Sensor Lab UI (11 featured + full catalog)
│   ├── speed/               # Speed test ViewModel & history charts
│   └── wifi/                # Wi-Fi analyzer ViewModel
├── infrastructure/
│   ├── database/            # netpilot.db, migrations, retention, restoreValidator
│   ├── monitoring/          # Event-driven monitoringCoordinator
│   └── native/              # Typed zero-mock TurboModule wrappers (NativeResult<T>)
├── content/                 # Auto-synced userManual.ts (via yarn docs:sync)
└── utils/                   # Pure math, MAC vendors, formatters + node:test suites
modules/                     # 8 pure Kotlin TurboModules (Codegen, zero expo-modules-core)
plugins/                     # Expo config plugins (security, signing, debug variant, ABI splits)
```

---

## 2. Pure Kotlin TurboModules (8/8 Active)

All local native modules use React Native Codegen (`src/specs/Native*.ts` + `BaseReactPackage`). There are **zero** remaining `expo-modules-core` local dependencies.

| Module | TurboModule Name | Package | Key Android APIs & Highlights | Unit Tests & Lint |
| --- | --- | --- | --- | --- |
| `modules/network-intent` | `NetPilotNetworkIntent` | `com.superhero.netpilot.intent` | Standard `android.settings.*` via `resolveActivity()`, `<queries>`, `launchDiagnosticCode()` (best-effort dialer prefill fallback), clipboard | `IntentCatalogTest` (4/4) |
| `modules/device-diagnostics` | `NetPilotDeviceDiagnostics` | `com.superhero.netpilot.device` | `Build`/`SOC_MODEL` (API 31+), `ActivityManager.MemoryInfo`, `StatFs`, `Display`, `CameraManager` (no CAMERA perm), `PowerManager.currentThermalStatus` (API 29+), Widevine `MediaDrm`, `BatteryManager` (`EXTRA_CYCLE_COUNT` API 34+), read-only CPU freqs (`null` if SELinux blocks) | `DeviceMetricsMathTest` (3/3) |
| `modules/cellular-diagnostics` | `NetPilotCellularDiagnostics` | `com.superhero.netpilot.cellular` | `TelephonyManager`, `SubscriptionManager`, `TelephonyCallback` (API 31+) / `PhoneStateListener` (API 26–30), LTE↔NR fallback guard, `n78`/`n77` fix, NR `SS-*`/`CSI-*`, LTE `CQI`/`TA`/`bandwidth`, `CellInfoCdma`, `cellTimestampMs`/`isStale` | `CellularMathTest` (6/6) · `0` `MissingPermission` |
| `modules/wifi-analyzer` | `NetPilotWifiAnalyzer` | `com.superhero.netpilot.wifi` | API 31+ `ConnectivityManager` `TransportInfo` (fallback `WifiManager.connectionInfo`), 2.4/5/6 GHz channels & widths incl. 320 MHz, Wi-Fi 4–7 labels, TX/RX speeds | `WifiMathTest` (4/4) · 1 `CoarseLocation` library hint |
| `modules/lan-scanner` | `NetPilotLanScanner` | `com.superhero.netpilot.lan` | Strict IPv4 validation, CIDR sweep, port scanner, **ICMP vs TCP fallback separation** (`icmpReceived`/`tcpFallbackReceived`), DNS benchmark, traceroute, Wake-on-LAN | `LanMathTest` (5/5) · Lint clean |
| `modules/network-speed` | `NetPilotNetworkSpeed` | `com.superhero.netpilot.speed` | OkHttp HTTPS-only multi-stream tests, **8 s / 250 MB phase caps**, **32 KB / 16 KB** buffers, Cloudflare-scoped headers, idle & loaded HTTP HEAD ping/jitter | `SpeedMathTest` (4/4) · 2 minor warnings |
| `modules/sensor-lab` | `NetPilotSensorLab` | `com.superhero.netpilot.sensors` | All `SensorManager` sensors, 11 featured flagged, dedicated `HandlerThread` throttled to **~10 Hz**, clean `unregisterListener` on stop/invalidate | `SensorMathTest` (4/4) · Lint clean |
| `modules/network-monitor` | `NetPilotNetworkMonitor` | `com.superhero.netpilot.monitor` | Event-driven `ConnectivityManager.NetworkCallback`, VPN combo classification, bounded ring buffer (`MonitorEventMath`), `onNetworkTransition` events, clean unregister | `MonitorEventMathTest` (2/2) · Lint clean |

---

## 3. Database Architecture (`netpilot.db`)

Managed via `src/infrastructure/database/` using `expo-sqlite` + Drizzle ORM with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`. Versioned via **`PRAGMA user_version`** inside transactions (`BEGIN`/`COMMIT`).

### Tables (14 Total)
`schema_migrations`, `device_profile`, `monitoring_sessions`, `network_snapshots`, `cell_snapshots`, `wifi_snapshots`, `speed_test_results`, `network_events`, `sensor_readings`, `battery_samples`, `app_settings`, `diagnostic_reports`, `adb_imports`, `motion_trips`.

### Retention, Integrity & Restore
- **Retention options:** `7` / **`30` (default)** / `90` / `180` days / `Indefinite`.
- Auto-cleanup prunes time-series tables only; **`diagnostic_reports` and `app_settings` are NEVER auto-deleted.**
- **Integrity:** `PRAGMA integrity_check` exposed in Settings/Privacy.
- **Restore validator:** Zod-validated JSON backups capped at **10 MB**, written in a single transaction.
- **Encryption honesty:** Ordinary SQLite relies on Android OS File-Based Encryption (FBE), **not** app-layer SQLCipher ([ADR-0008](ADR/0008-sqlcipher-keystore-evaluation.md)).

---

## 4. Speed Test Policy

- **Default endpoint:** Cloudflare Edge (`speed.cloudflare.com`) over **HTTPS only**. `Referer`/`Origin` headers are attached only when host matches Cloudflare. Custom HTTPS endpoints configurable in **Settings → Speed test server**.
- **Safety caps:** **8 s** max per phase · **250 MB** max per phase (**500 MB** max combined) · **32 KB** read / **16 KB** write streaming buffers · 1 stream (single) or 4–6 (Wi-Fi) / 2–4 (cellular).
- **Honest separation:** Speed test reports **HTTP HEAD** latency/jitter and loaded bufferbloat; LAN/dashboard ping separately reports ICMP vs TCP fallback so ICMP packet loss is never conflated with HTTP failures.

---

## 5. Monitoring & Performance

- **Event-driven monitoring:** `NetPilotNetworkMonitor` listens via `registerDefaultNetworkCallback()` while the app is active (zero polling loop). Persistent `WorkManager` / opt-in foreground monitoring is not yet enabled in `v2.0.0`.
- **UI thread safety:** All telephony, Wi-Fi, LAN, speed, sensor (~10 Hz `HandlerThread`), and DB writes execute off the main thread.
- **Gauge animation:** `SignalGauge` uses `requestAnimationFrame` exponential damping that stops immediately on convergence (`0%` idle CPU); `MotionGauge` uses GPU-accelerated `react-native-reanimated` `withSpring`.
- **Import caps:** DB restore **10 MB**, ADB `dumpsys` import **100 KB**.

---

## 6. Android Compatibility Matrix (`minSdk 26` – `targetSdk 37`)

| Feature / API | API 26–28 | API 29–30 | API 31–33 | API 34–37 |
| --- | --- | --- | --- | --- |
| Cellular listener | `PhoneStateListener` | `PhoneStateListener` | `TelephonyCallback` | `TelephonyCallback` |
| 5G NR (`CellInfoNr`) | Unavailable | If hardware exposes | Supported | Supported |
| Connected `WifiInfo` | `WifiManager.connectionInfo` | `WifiManager.connectionInfo` | `ConnectivityManager` `TransportInfo` | `ConnectivityManager` `TransportInfo` |
| SoC model / vendor | Unavailable | Unavailable | `Build.SOC_MODEL` / `SOC_MANUFACTURER` | Supported |
| Thermal status | Unavailable | `currentThermalStatus` | Supported | Supported |
| Battery cycle count | Unavailable | Unavailable | Unavailable | `EXTRA_CYCLE_COUNT` (OEM-dependent) |
| Intent visibility | Unrestricted | Unrestricted | Restricted to `<queries>` | Restricted to `<queries>` |

**OEM / SELinux caveats:** Real-time CPU% is unavailable where SELinux restricts `/proc/stat`; OEMs often block direct `SECRET_CODE` dial-code launches (NetPilot falls back to `ACTION_DIAL` prefill); standby SIM 2 freshness depends on modem throttling (`cellTimestampMs` + `isStale` displayed honestly).
