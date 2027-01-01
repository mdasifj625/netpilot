# NetPilot User Manual (`v2.0.0`)

NetPilot is a local-only, ad-free Android device and network diagnostics app. It reads real on-device telemetry—never fake signals, simulated speeds, or fabricated hardware specs. When a reading is blocked by permissions, OS restrictions, or OEM hardware, NetPilot shows **Unavailable** with a clear reason.

---

## Navigation (5 Tabs + Settings)

NetPilot uses **5 bottom tabs** plus header access to **Settings**, **Privacy centre**, **User manual**, and **About**:

- **Home:** Live executive snapshot (active data, latency, battery, RAM/storage), **Radio info** quick shortcut with info dialog, compact 2×2 system snapshot, and quick action shortcuts.
- **Network:** Dual-SIM **Cellular**, **Wi-Fi**, **LAN**, and **Speed** tabs.
- **Device:** **Hardware**, **Battery**, **System**, and **Sensors** (Sensor Lab) tabs.
- **Tools:** Compact **Utilities** (**GPS Speedometer**, **Developer Toolbox**, **ADB & Access Guide**), grouped **Radio & settings** shortcuts, and collapsible **Diagnostic dial codes**.
- **History:** Live **NetworkCallback** transition log, saved speed/trip counts, and the **Diagnostic Report Builder** (`JSON`, `CSV`, printable `HTML` with redaction ON by default).

---

## Quick Start

1. Open NetPilot and grant **Precise Location** and **Phone State** when prompted. Android requires these to display cell tower IDs, connected Wi-Fi SSID/BSSID, and nearby access points.
2. Check **Home** for your active link health, dual-SIM status, and quick **Radio info** shortcut.
3. Open **Network** to inspect **Cellular** (both SIMs), **Wi-Fi** channels/speeds, **LAN** devices, or run a **Speed** test.
4. Open **Device** to inspect SoC, RAM/storage, display, camera specs, battery health/current, Android system info, and live **Sensors**.
5. Open **Tools** for the **GPS Speedometer**, **20 offline Developer Tools**, **ADB guide**, validated Android settings shortcuts, and **Diagnostic dial codes**.
6. Open **History** to inspect live network transitions and export a redacted diagnostic report.

---

## Home Tab

- **2×2 Vitals Console:** Shows active data link (with tap-to-open **Cellular**), ping latency, battery level, and free RAM/storage (showing free out of total without truncation).
- **Radio info bar:** Placed directly below the vitals console for one-tap best-effort access to Android Radio Info. Tap the **Info** icon to open a theme-aware explanation dialog.
- **System snapshot:** Compact 2×2 summary of device platform, Android version, uptime, and thermal/network status.
- **Quick actions:** Paired shortcuts to **Cellular / Wi-Fi**, **Speed test / Engineering**, **Hardware / Battery**, and **History / Privacy**.

---

## Network Tab

Pull down on **Network** to refresh live readings.

### Cellular (Dual-SIM LTE / 5G NR)
- Compact dual-SIM cards keep **SIM 1** and **SIM 2** visible without scrolling; tap a card to expand full details.
- Displays carrier, PLMN (`MCC`/`MNC`), voice/data state, roaming flag, radio technology, band (e.g. `n78`, `B40`), `RSRP`/`RSRQ`/`SINR`, **NR `SS-*` and `CSI-*`**, **LTE `CQI`, `Timing Advance`, and `Bandwidth`**, neighbor cells, cell age (`cellTimestampMs`), and stale warnings.
- Uses **3GPP-aligned** LTE/5G NR RSRP thresholds (separate from legacy 2G/3G RSSI and Wi-Fi RSSI).

### Wi-Fi Analyzer
- Shows connected SSID/BSSID (when location permission is granted), band (`2.4 / 5 / 6 GHz`), channel & width (up to `320 MHz`), Wi-Fi standard (`Wi-Fi 4–7`), TX/RX link speeds, security type (`WPA3`, `WPA2`, `OWE`, `Open`), and channel recommendations.
- Uses Android 12+ `ConnectivityManager` `TransportInfo` when available.

### LAN Scanner & Diagnostics
- Discovers devices on your active Wi-Fi subnet with MAC vendor lookup and randomized-MAC detection.
- Includes port scanning, **Ping & packet loss** (explicitly separating **`icmpReceived`** from **`tcpFallbackReceived`**), DNS benchmark, traceroute, and Wake-on-LAN.

### Speed Test (`1 Gbps` Gauge)
- Precision matte **1 Gbps (`1000 Mbps`)** gauge with non-linear Ookla-style scale (**`0 · 5 · 10 · 25 · 50 · 100 · 250 · 500 · 1G`**), tapered mechanical needle with smooth animation, and non-overlapping status text below the dial.
- Measures **idle HTTP HEAD ping**, **jitter**, **download**, **upload**, and **loaded latency (bufferbloat grade)**.
- **Safety caps:** **8 s** max per phase and **250 MB** max per phase (**500 MB** max combined) over **HTTPS only**. Default endpoint is Cloudflare Edge (`speed.cloudflare.com`); custom HTTPS URLs can be set in **Settings**.

---

## Device Tab

### Hardware
- Compact **Platform & SoC** grid (`Build`, `SOC_MODEL`/`SOC_MANUFACTURER` on API 31+, ABI, cores, kernel, radio version, CPU frequencies when readable).
- **RAM & Storage** meters showing used, free, and total clearly.
- **Display** (`real metrics`, refresh rates, HDR), **Camera2** characteristics (no camera permission needed), and **Widevine DRM** level.
- *Disclaimer:* Real-time CPU% is **not** promised where SELinux or Android API restricts access.

### Battery
- 2×2 readings for level, status/plugged, health, technology, voltage (`mV`), temperature (`°C`), current (`CURRENT_NOW` / `CURRENT_AVERAGE`), charge/energy counters, power save mode, and cycle count (API 34+ where OEM reports).
- *Disclaimer:* Battery capacity estimates are **estimates (not factory-verified)**; NetPilot never claims degradation from voltage alone.

### System
- Android version, API level, security patch, build ID, thermal status (API 29+), read-only root binary path indicator (root is never required), and searchable **system features** catalog.

### Sensors (Sensor Lab)
- Enumerates all device sensors via `SensorManager` with **11 featured sensors** highlighted and a **Featured / All sensors** toggle.
- Streams live `X / Y / Z / magnitude` readings at ~10 Hz off the UI thread with **Pause / Resume / Reset** controls and automatic listener cleanup.

---

## Tools Tab

- **Utilities (compact grouped list):**
  - **GPS Speedometer:** Standalone **Run, Cycle, Bike, Car, and Train** speedometer with GPU-smooth Reanimated spring needle, auto-pause, pace/heading/elevation, optional screen-off background tracking, **fullscreen HUD** in the nav bar (with **Mirror on/off** for windshield reflection), and **GPX / CSV** trip export with filtering and pagination.
  - **Developer Toolbox (20 offline tools):** JSON formatter, Base64, URL encode/decode, **JWT decoder (local decode only — NOT signature verification)**, UUID v4, pure JS SHA-256, Regex tester, Epoch ↔ ISO, IPv4 CIDR, Subnet mask ↔ prefix, Base converter, Hex ↔ RGB, Query parser, Case/slug converter, Byte/bitrate converter, Password entropy, HTTP status reference, and Text diff summary.
  - **Advanced access & ADB guide:** Privilege boundary table, copyable read-only `dumpsys` commands (zero shell execution), and Zod-validated importer (**100 KB** cap).
- **Radio & settings (grouped list):** Standard `android.settings.*` shortcuts validated via `PackageManager.resolveActivity()`, plus optional best-effort **Android testing menu** (`RadioInfo` / `*#*#4636#*#*`). Toggle **Notes** to show/hide fallback explanations, privilege tiers, and intent actions.
- **Diagnostic dial codes (collapsible):** 8 AOSP/OEM codes (`*#06#`, `*#*#4636#*#*`, `*#*#426#*#*`, `*#*#225#*#*`, `*#0*#`, `*#*#6484#*#*`, `*#*#3646633#*#*`, `*#*#2846579#*#*`). Direct launch is best-effort and falls back honestly to `ACTION_DIAL` prefill when blocked by the OEM.

---

## History & Report Builder

- **Live network event log:** Tracks transport transitions (`wifi`, `cellular`, `ethernet`, `vpn`, `none`), validation, and metered changes via `ConnectivityManager.NetworkCallback`.
- **Saved data summary:** Counts for recorded speed tests and GPS trips.
- **Diagnostic Report Builder:** Choose **JSON**, **CSV**, or printable **HTML**, preview output, and share. **Redaction is ON by default**—stripping **SSID**, **BSSID**, **Public IP**, **Cell ID/CGI**, and **GPS coordinates** unless you explicitly turn it off.

---

## Settings, Themes & Privacy

- **Themes:** **Dark** (default matte graphite), **AMOLED** (true black), **Light**, or **System** — all verified for WCAG AA (`>= 4.5:1`) contrast.
- **Speed test & ping:** Custom ping target, refresh interval, haptics, custom **HTTPS** speed endpoints, and opt-in **Public IP / ISP lookup** (**OFF by default**).
- **GPS Speedometer defaults:** Units (`km/h`, `mph`, `m/s`), default activity mode, auto-pause, keep screen awake, trip export/clear.
- **Retention & integrity:** Default **30 days** (`7 / 30 / 90 / 180 / Indefinite`). Auto-cleanup never deletes user-created `diagnostic_reports` or `app_settings`. Includes SQLite `PRAGMA integrity_check` and Zod-validated backup restore (**10 MB** cap).
- **Honest security note:** Ordinary `netpilot.db` uses Android OS File-Based Encryption (FBE), not app-layer SQLCipher encryption. Backups (`allowBackup=false`) and cleartext HTTP (`usesCleartextTraffic=false`) are disabled.

---

## Troubleshooting

- **Missing Wi-Fi SSID or cell tower IDs:** Enable system **Location** and grant **Precise Location** + **Phone State**.
- **SIM 2 shows stale or missing values:** Some dual-SIM modems throttle inactive-SIM updates; pull down on **Network** to request a fresh update.
- **LAN scan returns no devices:** Connect to Wi-Fi (not cellular) and check that **AP/Client Isolation** is disabled on your router.
- **Dial code opens Phone app instead of secret menu:** Most OEMs block direct `SECRET_CODE` broadcasts from normal apps; complete the call/code manually if supported.
- **Speed test fails:** Verify connectivity, VPN/firewall access to `speed.cloudflare.com`, or set custom **HTTPS** URLs in **Settings**.
- **GPS Speedometer says "Searching":** Move outdoors with clear sky view and confirm **Precise Location** is enabled.
