# NetPilot Product Requirements Document (PRD)

**Product:** NetPilot (`com.superhero.netpilot`)  
**Tagline:** Your Phone. Your Network. Your Diagnostics.  
**Platform:** Android (`minSdkVersion 26` / Android 8.0+, `compileSdkVersion 37`, `targetSdkVersion 37`)  
**Framework:** Expo SDK 58 prebuild shell + React Native `0.88.2` + TypeScript strict + Pure Kotlin TurboModules (Codegen)  
**Storage:** Local-only SQLite (`netpilot.db`) + MMKV preferences  
**Backend / Auth / Cloud / Ads / Analytics:** **None.**

---

## 1. Product Vision & Personas

Target users are **advanced Android users, network/software engineers, RF enthusiasts, and field technicians** needing a single, truthful, ad-free diagnostic instrument on their device. NetPilot combines cellular RF analysis, Wi-Fi/LAN diagnostics, speed/latency testing, hardware/battery/system inspection, a sensor laboratory, event-driven network monitoring, 20 isolated developer utilities, safe Android engineering shortcuts, validated ADB output import, and privacy-first reporting.

## 2. Non-Goals (Hard Boundaries)

- No user accounts, cloud sync, backend servers, ads, analytics, or automatic uploads.
- No collection of IMEI, IMSI, passwords, call logs, SMS, or contacts.
- No root exploits, arbitrary shell command execution, silent permission escalation, or unsupported modem band-locking claims.
- No fabricated/hardcoded mock telemetry in production or web builds.
- Deferred beyond `v2.0`: Wi-Fi floorplan heatmap (`v2.1`), local VPN packet capture (`v2.2`).

## 3. Requirements Traceability Matrix

| ID | Requirement (`upgrade.md` Sec) | Implementation Target | Primary Native / API | Permissions | Tests | Known Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| FR-01 | 5-tab navigation + header Settings (§6) | `src/app/(tabs)/`, `src/app/settings.tsx` | `expo-router` | None | RNTL nav, Maestro #1 | None |
| FR-02 | Home dashboard w/ stale/timestamp/cards (§7) | `src/features/home/` | Aggregates native modules | Optional Phone/Loc | RNTL states, Maestro #1 | Restricted fields show `—` |
| FR-03 | Dual-SIM LTE/NR cellular & neighbors (§8) | `modules/cellular-diagnostics` (Stage 3) | `TelephonyManager`, `SubscriptionManager`, `TelephonyCallback`, `ServiceState`, `CellInfo*` | `READ_PHONE_STATE`, `ACCESS_FINE_LOCATION` | JUnit parser, Jest math, Maestro #4 | OEM/carrier hides NR/CA/CQI; throttled modem scan |
| FR-04 | Radio & Engineering Centre + matrix (§9) | `modules/network-intent` (Stage 1 spike + Stage 3 UI) | `Settings.*`, `PackageManager.resolveActivity()` | None | JUnit intent matrix, RNTL | `*#*#4636#*#*` blocked on some OEMs |
| FR-05 | Advanced Access, ADB ref & importer (§10) | `src/features/engineering/` (Stage 5) | Local Zod parsers, read-only root check | None | Jest dumpsys fixtures, Maestro #11 | No shell execution |
| FR-06 | Wi-Fi diagnostics & 2.4/5/6 GHz analyzer (§11) | `modules/wifi-analyzer` (Stage 4) | `WifiManager`, `ConnectivityManager`, `NetworkCapabilities`, `LinkProperties` | `ACCESS_WIFI_STATE`, `CHANGE_WIFI_STATE`, `ACCESS_FINE_LOCATION` | JUnit, Jest spectrum, Maestro #5 | Android scan throttling (4 scans / 2 min FG) |
| FR-07 | LAN discovery, ports, ping, DNS, trace, WoL (Bonus) | `modules/lan-scanner` (Stage 4) | `ProcessBuilder("ping")`, Sockets, UDP DNS/WoL | `INTERNET`, `ACCESS_NETWORK_STATE` | JUnit validation, Jest | ICMP blocked on some networks |
| FR-08 | Internet speed, TCP/HTTPS, IPv4/v6, bloat (§12) | `modules/network-speed` (Stage 4) | OkHttp streaming, `ConnectivityManager` | `INTERNET`, `ACCESS_NETWORK_STATE` | JUnit, Jest math, Maestro #6–7 | Public server policy limits; cellular data cost |
| FR-09 | Device hardware & OS system info (§13) | `modules/device-diagnostics` (Stage 2) | `Build`, `ActivityManager`, `StatFs`, `Display`, `CameraManager`, `MediaCodecList`, `MediaDrm`, `PowerManager` | None | JUnit, RNTL | SELinux blocks live CPU freq/util on many devices |
| FR-10 | Battery diagnostics & session curve (§14) | `modules/device-diagnostics` (Stage 2) | `ACTION_BATTERY_CHANGED`, `BatteryManager` | None | JUnit wattage math, RNTL | Cycle count / mfg date API 34+ OEM-dependent |
| FR-11 | Sensor Laboratory (11 featured + all) (§15) | `modules/sensor-lab` (Stage 5) | `SensorManager`, `SensorEventListener` | None (Step optional `ACTIVITY_RECOGNITION`) | JUnit lifecycle, Jest | High-rate recording opt-in only |
| FR-12 | Event-driven Network Monitoring Engine (§16) | `modules/network-monitor` (Stage 6) | `NetworkCallback`, `TelephonyCallback`, WorkManager, opt-in FGS | `POST_NOTIFICATIONS`, `FOREGROUND_SERVICE` (opt-in) | JUnit debounce, Maestro #8 | OEM battery killers limit background execution |
| FR-13 | 20 Developer Toolbox utilities (§17) | `src/features/dev-tools/` (Stage 5) | Local JS/Kotlin crypto, OkHttp HTTP/TLS/WS, `expo-camera` (QR scan) | `CAMERA` (on-demand QR scan only) | Jest per tool, JUnit TLS | JWT decode != verify; HTTP size/timeout caps |
| FR-14 | SQLite 14-table DB, migrations, restore (§18) | `src/infrastructure/database/` (Stage 1) | `expo-sqlite`, Drizzle ORM | None | Jest/SQLite tests, Maestro #9, #12 | Standard SQLite uses FBE (`ADR-0008`) |
| FR-15 | Privacy Centre, redaction, security (§19) | `src/features/privacy/` (Stage 6) | Android Keystore eval, redactor | None | Jest redactor, RNTL | See `ADR-0008` |
| FR-16 | Unslop design system + 14 components (§20) | `src/design-system/` (Stage 1) | React Native, `IBM Plex Sans`, `JetBrains Mono` | None | RNTL theme/a11y tests | None |
| FR-17 | History & JSON/CSV/PDF Report Builder (§21) | `src/features/history/` (Stage 6) | `expo-print` (PDF), `Share` | None | Jest CSV/JSON/PDF, Maestro #10 | Redaction ON by default |
| FR-18 | Preserved GPS Speedometer (Bonus) | `src/features/motion/` (Stage 5) | `expo-location`, `expo-task-manager` | Location (FG/optional BG) | Jest motion math | Moved to `Tools → GPS Speedometer` |

## 4. Success Criteria (Definition of Done)

Every feature passes all 12 items in `docs/upgrade.md` §26: real implementation, correct native API, typed contracts, permission denial handling, unsupported-device handling, unavailable-field rendering, lifecycle cleanup, loading/error states, automated tests, documentation, successful Android build, and explicit physical-device verification status in [PROJECT_STATUS.md](PROJECT_STATUS.md).
