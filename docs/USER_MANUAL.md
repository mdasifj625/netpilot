# NetPilot User Manual

NetPilot is an on-device Android network diagnostics and GPS mobility app covering **Wi-Fi**, **Dual-SIM cellular**, **LAN discovery**, **speed & bufferbloat testing**, a **GPS distance speedometer**, and **Ping / DNS / Traceroute** utilities — with zero ads, trackers, or analytics.

---

## Navigation

NetPilot keeps **4 focused bottom tabs** plus quick modal screens so every tool is one tap away:

- **Dashboard (Tab 1):** Live Wi-Fi, Dual-SIM cellular, Rx/Tx/Ping telemetry bar, IP diagnostics, hardware summary, and quick actions.
- **WiFi (Tab 2):** Wi-Fi analyzer, channel spectrum chart, LAN subnet scanner, port audit, and Wake-on-LAN.
- **Net Speed (Tab 3):** Multi-stream bandwidth test with smooth non-linear gauge, bufferbloat grade, composite radar score, and paginated SQLite history.
- **Motion (Tab 4):** Real-time GPS distance speedometer for **Run**, **Cycle**, **Bike**, **Car**, and **Train** with auto-pause, pace, elevation gain, HUD mirror mode, screen-off background recording, and saved GPX/CSV trips.
- **Tools (Dashboard → Tools, or Settings):** Live traffic monitor with sparkline, ICMP/TCP Ping & packet loss, DNS resolver benchmark, and Traceroute.
- **Settings (Header gear icon):** Ping target presets, refresh rate, haptics, privacy toggle, custom HTTPS speed servers, and CSV/JSON export.
- **About (Header info icon):** Capability summary, live runtime stack (Expo, React Native, Android API), quick links, User Manual, GitHub links, and privacy summary.

---

## Quick Start Flow

1. Launch NetPilot and grant **Precise Location** and **Phone State** when prompted. Android requires these to display Wi-Fi SSIDs, nearby access points, and cell tower details.
2. Open **Dashboard** to verify active link health, band (for example `n78`, `B40`, or `5 GHz`), IP configuration, and live ping.
3. Switch to **WiFi** to find the strongest signal spot, check the least-congested channel, or sweep **LAN Devices**.
4. Run a **Net Speed** test to measure idle ping, jitter, download, upload, and **bufferbloat** grade.
5. Open **Motion** whenever you want a live GPS speedometer for running, cycling, biking, driving, or train travel.
6. Tap **Tools** on Dashboard whenever you need **Ping/Loss**, **DNS Benchmark**, or **Traceroute**.

---

## Dashboard

The Dashboard updates automatically on your chosen refresh interval (default **5s**). Pull down anytime to trigger an immediate refresh plus a fresh ping probe.

### Active Link Cards

- **Wi-Fi Link (primary when on Wi-Fi):** Shows RSSI (`dBm`), quality badge, band (`2.4 / 5 / 6 GHz`), link speed (`Mbps`), frequency, resolved vendor, and tap-to-copy BSSID.
- **Cellular Link (primary on mobile data, compact strip while on Wi-Fi):** Built-in **Dual-SIM switcher** (`★` marks your active data SIM). Displays carrier name, clean inline tech and band label (for example `5G SA • n78` or `LTE • B40`), RSRP (or RSSI on 2G/3G), tap-to-copy `CGI`, and a compact 3-column grid showing only available metrics (`SINR`, `RSRQ`, `PCI`, `eNodeB`/`gNodeB`, `Sector`/`NR Cell`, `TAC`/`LAC`).
- **Neighbors:** Expand the **Neighbors** strip inside the cellular card to inspect up to 12 nearby LTE/NR cells sorted by strongest RSRP.

### Live Telemetry Bar & Quick Actions

- **Rx / Tx Rates:** Passive receive and transmit speeds rounded to **2 decimal places** (`B/s`, `KB/s`, `MB/s`). Consumes zero test data.
- **Ping:** Live latency (`ms`) with an inline sparkline against your configured ping target.
- **Mobile:** Opens Android Mobile Network Settings.
- **Radio:** Attempts to open hidden OEM `RadioInfo` menus (falls back to the dialer prefilled with `*#*#4636#*#*` if blocked).
- **Tools:** Opens the Network Tools modal.
- **Report:** Shares a plain-text diagnostic snapshot for ISP support tickets or troubleshooting notes.

### IP Diagnostics & Device Info

- Displays `IPv4/CIDR`, `Gateway`, `DNS`, `IPv6` (when assigned), `Interface`, and inline `VPN` + `ONLINE` / `METERED` badges. Tap any value row to copy it.
- Expand **Device Hardware Info** for Brand/Model, OS & Android API level, Build ID, RAM & CPU ABI, Device Type/Year, and App Version.

---

## Health & Signal Ratings

The health banner combines **signal strength (55%)** and **ping latency (45%)** and displays the exact reading right next to the badge (for example `42 ms • -61 dBm`).

- **Optimal (Green):** Wi-Fi `≥ -58 dBm` and `< 50 ms` ping; Cellular `≥ -85 dBm` and `< 75 ms` ping.
- **Good / Stable (Blue):** Wi-Fi `-59` to `-78 dBm` and `< 100 ms`; Cellular `-86` to `-110 dBm` and `< 140 ms`.
- **Fair (Amber):** Wi-Fi `-79` to `-86 dBm` and `< 170 ms`; Cellular `-111` to `-118 dBm` and `< 230 ms`.
- **Weak / Poor (Red):** Wi-Fi below `-86 dBm` or `≥ 280 ms`; Cellular below `-118 dBm` or `≥ 350 ms`.

---

## Cellular Bands & Metrics Guide

Bands starting with **`n`** are **5G NR**; bands starting with **`B`** are **4G LTE**.

### Common Bands

- **`n78` (5G NR • 3.5 GHz C-Band):** Primary high-speed, high-capacity 5G band used across India, Europe, Asia, and Australia.
- **`n77` (5G NR • 3.7 GHz C-Band):** High-speed 5G widely deployed in the US, Japan, and other regions.
- **`n41` (5G NR • 2.5 GHz):** Balanced speed and indoor wall penetration.
- **`n28` (5G NR • 700 MHz):** Long-range, strong indoor and rural 5G coverage.
- **`n5` / `n8` / `n20` / `n71` (5G NR • 600–900 MHz):** Low-band wide coverage layers.
- **`B40` / `B41` / `B38` (4G LTE • 2.3–2.6 GHz):** High-capacity TDD urban LTE bands.
- **`B1` / `B3` / `B7` (4G LTE • 1.8–2.6 GHz):** Core FDD capacity LTE bands.
- **`B5` / `B8` / `B20` / `B28` (4G LTE • 700–900 MHz):** Low-band indoor and rural LTE bands.

### Key Radio Metrics

- **RSRP:** Reference Signal Received Power (`dBm`) — primary LTE/5G signal strength.
- **RSRQ:** Reference Signal Received Quality (`dB`) — `-10 dB` is clean; below `-16 dB` indicates congestion.
- **SINR:** Signal-to-Interference-plus-Noise Ratio (`dB`) — above `13 dB` is great; below `0 dB` is noisy.
- **PCI:** Physical Cell ID (`0–503` LTE, `0–1007` NR) identifying a specific radio sector.
- **eNodeB / gNodeB:** Serving 4G / 5G tower (base station) identifier.
- **Sector / NR Cell:** Specific antenna sector on the serving tower.
- **TAC / LAC:** Tracking or Location Area Code grouping nearby towers.
- **CGI:** Cell Global Identity (`MCC-MNC-TAC-CID`) uniquely identifying a single sector.
- **5G SA vs NSA:** `SA` uses a pure 5G core and radio; `NSA` anchors on a 4G LTE cell paired with a 5G carrier.

---

## WiFi Analyzer & LAN Discovery

Use the toggle at the top of the **WiFi** tab to switch between **WiFi Analyzer** and **LAN Devices**.

### WiFi Analyzer

- **Connected Wi-Fi Card:** Signal strength bar, **Sweet Spot Finder** sparkline (walk around to locate peak coverage), security label, frequency, link speed, and vendor.
- **Channel Spectrum Chart:** RSSI-weighted congestion chart across **2.4 GHz** (`1, 6, 11`), **5 GHz** (`36–64, 100–112, 149–161`), and **6 GHz** (`1–101`). The least-congested channel is highlighted in green.
- **Discovered Networks:** Tap **Scan** to refresh manually. Shows channel width (`20–320 MHz`), Wi-Fi generation (`4/5/6/6E/7`), manufacturer (or `Private MAC` for randomized addresses), and security badge.

> **Tip:** Android 9+ limits foreground apps to 4 Wi-Fi scans per 2 minutes. When throttled, NetPilot keeps cached results visible and shows `Android scan throttled`.

### Wi-Fi Security Labels

- **WPA3 / WPA2/WPA3 / WPA2:** Strong modern encryption (green).
- **OWE (Enhanced Open):** Encrypted open Wi-Fi without a password.
- **WPA (Legacy) / WEP (Insecure):** Outdated and vulnerable (red).
- **Open (Unsecured):** Unencrypted network (`[ESS]`); avoid sensitive traffic without a VPN (red).

### LAN Devices

1. Tap **Start LAN Discovery** to sweep the active IPv4 CIDR subnet (capped at 1,022 hosts). Tap **Cancel Scan** anytime to stop.
2. Each host lists IP, reverse hostname (when available), device icon, and ICMP round-trip time (RTT).
3. Tap any device to audit **30 common service ports** (SSH, HTTP/S, SMB, RTSP, MQTT, SSDP, mDNS, Home Assistant `8123`, JetDirect `9100`, ADB `5555`, Plex `32400`, and more).
4. Enter comma-separated custom ports (`1–65535`) and tap **Probe** for targeted checks.
5. Enter a MAC address (`AA:BB:CC:DD:EE:FF`) and tap **Wake** to broadcast a Wake-on-LAN magic packet on UDP port 9.

---

## Net Speed Test

Powered by a native multi-threaded OkHttp engine with a **fixed non-linear scale** (`0, 5, 10, 25, 50, 100, 250, 500, 1G`) and spring-driven needle animation so the sweep stays smooth without snapping backward mid-test.

### Test Phases

1. **Idle Ping & Jitter:** Runs 1 discarded warm-up probe (removes DNS/TLS setup overhead), then averages 6 measured probes.
2. **Download:** Runs parallel streams (`6` on Wi-Fi, `4` on cellular, or `1` in single-stream mode) for 8 seconds while probing loaded latency.
3. **Upload:** Runs parallel streams (`4` on Wi-Fi, `2` on cellular, or `1` in single-stream mode), excluding the first `500 ms` TCP slow-start window while probing loaded latency.
4. **Results:** Shows final throughput, composite score (`0–100`) weighted across download, upload, ping, and jitter, radar chart, and **Bufferbloat** grade.

### Bufferbloat Grades (Loaded Latency)

- **Grade A+ (`< 5 ms` added):** Virtually zero bufferbloat under load.
- **Grade A (`< 30 ms` added):** Smooth calls, gaming, and streaming during heavy transfers.
- **Grade B (`< 60 ms` added):** Minor latency spike when saturated.
- **Grade C (`< 120 ms` added):** Moderate jitter; video calls may stutter.
- **Grade D (`< 250 ms` added):** Noticeable lag while downloading or uploading.
- **Grade F (`250 ms+` added):** Severe bloat — consider enabling router SQM/QoS.

### History & Advanced Options

- Toggle **Multi-Connection Streams** off inside **Advanced Configuration** to check for single-stream ISP throttling.
- Switch between **Cloudflare Edge** and your custom HTTPS endpoints configured in **Settings**.
- Results are saved locally in SQLite with connection type (`WiFi` + SSID or active SIM + carrier/band), jitter, loaded latencies, server, and optional ISP.
- Filter by **All / WiFi / Cellular**, page through records (`5` per page with **Prev / Next** controls), delete single records, or export CSV/JSON from **Settings**. The trend bar chart always reflects the latest 10 tests matching the active filter.

---

## GPS Speedometer (Motion Tab)

Open **Motion** for real-time physical speed and trip tracking (independent of internet throughput). The gauge uses a distinct **Motorsport Cockpit Cluster** design with a machined bezel, compass rim ticks, segmented LED sweep, redline zone, and a mode-reactive carbon-weave backdrop.

- **Activity Profiles:** Scroll the top mode rail to switch between **Run** (`0–25 km/h` with live pace), **Cycle** (`0–60 km/h`), **Bike** (`0–160 km/h`), **Car** (`0–220 km/h`), and **Train** (`0–350 km/h` with relaxed accuracy tolerance for rail windows).
- **Smooth & Filtered GPS:** Prefers OS Doppler speed, gates noisy fixes by accuracy, clamps stationary drift, rejects teleport spikes, and smooths needle motion with exponential averaging + Reanimated springs.
- **Recording & Background Tracking:** Tap **Start Trip** to track distance, elapsed & moving time, avg/max speed, current pace (or compass heading in **Car** / **Train** modes), and elevation gain inside a compact cockpit readout. Toggle **Auto-Pause** for accurate moving averages, or tap **Enable Screen-Off GPS** to keep recording with a persistent foreground notification when the screen is locked.
- **Fullscreen HUD Mode:** Tap **HUD** in the top-right header for a pure-black fullscreen night readout. Inside HUD mode, toggle **Mirror On / Off** at the top-left to flip the display horizontally (`scaleX: -1`) for windshield/dashboard reflection at night.
- **Saved Trips & Export:** Trips save locally in SQLite (`motion_trips`) with color-coded filter pills (**All / Run / Cycle / Bike / Car / Train**), pagination, **GPX** per-trip route export, and **CSV** summary export.

---

## Network Tools

Open from **Dashboard → Tools** or **Settings → Network Tools**:

- **Live Traffic Monitor:** Active transport and interface badge, real-time **2-decimal** `Download` and `Upload` rates (`B/s`, `KB/s`, `MB/s`), session peaks, dual Rx/Tx sparkline, and **since-boot** `Wi-Fi / Other` vs `Mobile Data` totals.
- **Ping & Packet Loss:** Runs 6 ICMP probes (falling back to TCP port `443` if ICMP is blocked) against any host or presets (Gateway, `1.1.1.1`, `8.8.8.8`, `google.com`), showing loss %, min/avg/max, jitter, and individual samples.
- **DNS Benchmark:** Sends raw UDP port-53 A-record queries comparing your active network DNS against Cloudflare (`1.1.1.1`), Google DNS (`8.8.8.8`), Quad9 (`9.9.9.9`), and AdGuard DNS (`94.140.14.14`). Tap any row to copy its IP.
- **Traceroute:** Runs a hop-by-hop TTL sweep (up to 15 hops) displaying router IP, reverse hostname, and RTT.

---

## Settings, Privacy & Security

Open **Settings** from the header gear icon. A live summary strip at the top shows your active **Refresh** interval, **Server** (`Edge` / `Custom`), **ISP Lookup** state, and **Saved** test count.

- **Telemetry & Controls:** Set the **Dashboard Ping Target** (defaults to `1.1.1.1` with quick preset chips), pick a **Refresh Interval** (`2s`, `5s`, `10s`, or `30s`) on the segmented selector, and toggle **Haptic Feedback**. Changes confirm with an inline **SAVED** badge.
- **GPS Speedometer:** Choose **Speed Units** (`km/h`, `mph`, `m/s`), **Default Activity Mode** (`Run`, `Cycle`, `Bike`, `Car`, `Train`), **Auto-Pause When Stopped**, **Keep Screen Awake**, and **Screen-Off Background Recording**, or **Export Trips** (CSV) and **Clear Trips**.
- **Speed Test Server:** Defaults to Cloudflare Edge. Enter custom **HTTPS** download and upload URLs (validated as `https://` in both the UI and native module) or tap **Use Default** to revert to Cloudflare.
- **Privacy & Security:** **Public IP / ISP Lookup** is **off by default**; when enabled, the Speed tab queries `api.ipify.org` and `ipwho.is` with strict timeouts and IP validation. Security badges confirm **Zero Analytics**, **HTTPS Only**, and **No Cloud Backup**.
- **Data & Export:** Shows the saved test count, **Export CSV**, **Export JSON**, **Clear Speed History** (automatically disabled when empty), and **Reset All Settings to Defaults**.
- **Quick Links:** Jump straight to **Network Tools**, this offline **User Manual**, or **About NetPilot**.
- **Security Defaults:** Zero ads or analytics SDKs, background location used **only** during active opt-in GPS trip recording with a visible foreground notification, Android backups disabled (`allowBackup="false"`), plaintext HTTP disabled (`usesCleartextTraffic="false"`), and external links restricted to `https://`.

---

## Troubleshooting

- **Missing Wi-Fi SSID or cell data:** Grant **Precise Location** (not Approximate), turn system **Location** ON, and allow **Phone State**.
- **SIM 1 vs SIM 2 missing fields:** Some OEM modems briefly omit inactive-SIM cell IDs until a radio refresh arrives; pull down on Dashboard to retry.
- **LAN scan finds zero devices:** Ensure you are on Wi-Fi (not cellular) and that **AP/Client Isolation** is disabled on your router.
- **Radio Info opens dialer:** Your phone maker restricts direct launch — dial `*#*#4636#*#*` manually or use **Mobile**.
- **Speed test error banner:** Check connectivity, VPN/firewall rules against `speed.cloudflare.com`, or configure custom **HTTPS** endpoints in **Settings**.
- **GPS speedometer shows "Searching" or weak lock:** Step outdoors with a clear sky view (indoors or tinted train windows weaken satellite signal), turn system **Location** ON, and confirm **Precise Location** is granted.
