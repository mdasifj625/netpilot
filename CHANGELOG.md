# Changelog

All notable changes to **NetPilot** (`com.superhero.netpilot`) are documented in this file.

## [2.0.0] — 2027-01-01

Complete `v2.0.0` architecture, design, and feature upgrade across 7 milestone stages (`v1.5.0` → `v2.0.0`, 43 commits on `feat/netpilot-v2`).

### Highlights
- **8/8 pure Kotlin React Native TurboModules via Codegen** — zero remaining `expo-modules-core` dependencies in `modules/*`:
  - `network-intent` (`NetPilotNetworkIntent`) — standard `android.settings.*` shortcuts validated via `PackageManager.resolveActivity()`, `<queries>`, and best-effort `launchDiagnosticCode()` dialer fallback.
  - `device-diagnostics` (`NetPilotDeviceDiagnostics`) — Hardware/SoC (`SOC_MODEL` API 31+), RAM/Storage, Display, Camera2 (no camera permission), Widevine DRM, Thermal status (API 29+), Battery diagnostics (`EXTRA_CYCLE_COUNT` API 34+), read-only CPU freqs (`null` when SELinux blocks).
  - `cellular-diagnostics` (`NetPilotCellularDiagnostics`) — Dual-SIM LTE/5G NR, `TelephonyCallback` (API 31+) with `PhoneStateListener` fallback, LTE↔NR fallback guard, `n78`/`n77` band overlap fix, NR `SS-*`/`CSI-*`, LTE `CQI`/`TA`/bandwidth, `CellInfoCdma`, `cellTimestampMs`/`isStale` flags, `0` `MissingPermission` lint errors.
  - `wifi-analyzer` (`NetPilotWifiAnalyzer`) — API 31+ `ConnectivityManager` `TransportInfo`, 2.4/5/6 GHz channels & widths up to 320 MHz, Wi-Fi 4–7 labels, TX/RX speeds.
  - `lan-scanner` (`NetPilotLanScanner`) — CIDR sweep, port scanner, DNS benchmark, traceroute, Wake-on-LAN, and explicit **ICMP vs TCP fallback** separation.
  - `network-speed` (`NetPilotNetworkSpeed`) — HTTPS-only multi-stream speed tests with **8 s / 250 MB phase caps**, 32 KB / 16 KB buffers, Cloudflare-scoped headers, and idle/loaded HTTP HEAD latency.
  - `sensor-lab` (`NetPilotSensorLab`) — full `SensorManager` catalog, 11 featured sensors flagged, ~10 Hz off-main-thread `HandlerThread` streaming, clean unregister.
  - `network-monitor` (`NetPilotNetworkMonitor`) — event-driven `ConnectivityManager.NetworkCallback` transition monitor with VPN combo classification and bounded ring buffer.
- **5-Tab Matte `unslop` Redesign (`Dark`, `AMOLED`, `Light`):**
  - Verified **WCAG AA (`>= 4.5:1`)** contrast across all themes, `IBM Plex Sans` + `JetBrains Mono` (`tabular-nums`), `11sp` floor, zero glow blobs / dot-matrix wallpaper, and 14+ reusable design-system components.
  - **Home:** Upgraded Active Data card (5-segment signal bar, `RSRP`/`RSSI` label, `SINR · RSRQ` / `PCI` footer with zero duplicate band), compact 2×2 vitals console, **Radio info** bar with custom theme-aware info modal, 2×2 system snapshot, and paired quick actions.
  - **Network:** Pull-to-refresh, compact dual-SIM cards, and **1 Gbps (`1000 Mbps`) Speed Test** gauge (9-point non-linear scale `0 · 5 · 10 · 25 · 50 · 100 · 250 · 500 · 1G`, tapered mechanical needle, smooth `rAF` damping, non-overlapping status text, zero button overlap).
  - **Device:** Compact `Hardware / Battery / System` panels + live `Sensors` tab.
  - **Tools:** Simplified grouped layout with collapsible `Notes` & `Diagnostic dial codes`, **20 offline Developer Tools** (incl. JWT local decode only), read-only **ADB & Access Guide** (100 KB Zod importer), and unslopped **GPS Speedometer** (Reanimated spring needle, `HUD` moved to nav bar, dead `Speedometer.tsx` removed).
  - **History:** Live `NetworkCallback` event log, test/trip counts, and **Diagnostic Report Builder** (`JSON` / `CSV` / printable `HTML`, **redaction ON by default** stripping SSID, BSSID, Public IP, Cell ID/CGI, and GPS).
- **Unified `netpilot.db` & Side-by-Side Debug Build:**
  - 14 versioned tables (`PRAGMA user_version`, `WAL`, `foreign_keys = ON`), **30-day default retention** (`diagnostic_reports` never auto-deleted), `PRAGMA integrity_check`, and 10 MB Zod backup restore validator.
  - Debug builds install side-by-side as **`NetPilot Dev`** (`com.superhero.netpilot.dev`, `2.0.0-dev`) alongside production `com.superhero.netpilot`.
- **Lean, Synced Documentation & E2E Flows:**
  - Consolidated docs into 6 authoritative files (`USER_MANUAL.md` synced to `src/content/userManual.ts`, `ARCHITECTURE.md`, `UI_UX.md`, `SECURITY_AND_PRIVACY.md`, `DEVELOPMENT.md`, `PROJECT_STATUS.md`) plus `docs/ADR/` and **12 Maestro E2E flows** under `maestro/`.

### Verification
- `yarn format && yarn verify` — **PASSED** (exit 0): `docs:sync`, `tsc --noEmit`, `eslint`, `ktlint`, `prettier --check`, `node --test` (**26/26**), Jest (**23/23** across 6 suites).
- Native Kotlin JUnit suites across **8/8 modules** (**32/32 passed**).
- Android Lint enabled across all modules (`lan-scanner`, `sensor-lab`, `network-monitor`: `No issues found.`).

### Honest Notes / Known Limitations
- Ordinary `netpilot.db` uses Android OS File-Based Encryption (FBE), not app-layer SQLCipher.
- JWT tool is **local decode only (NOT signature verification)**; battery capacity estimates are not factory-verified; real-time CPU% is unavailable where SELinux restricts it.
- Physical Android device QA and `maestro test maestro/` were not executed in the build environment (no device / Maestro CLI attached).
- Background monitoring (`WorkManager` / opt-in foreground service) is deferred post-`v2.0.0`.
