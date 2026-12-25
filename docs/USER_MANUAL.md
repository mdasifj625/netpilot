# NetPilot User Manual

NetPilot is an on-device Android network diagnostics app covering **Wi-Fi**, **Dual-SIM cellular**, **LAN discovery**, **speed & bufferbloat testing**, and **Ping / DNS / Traceroute** utilities — with zero ads or analytics.

---

## Quick Start Flow

1. **Launch NetPilot** and grant **Precise Location** and **Phone State** permissions when prompted. Android requires these to reveal Wi-Fi SSIDs, nearby access points, and cell tower details.
2. Open the **Dashboard** tab to confirm your active connection health, IP setup, live throughput, and ping latency.
3. Switch to **WiFi** to inspect channel congestion or scan your local network (**LAN Devices**).
4. Run a **Speed** test to measure idle latency, jitter, download, upload, and **bufferbloat** grade.
5. Use **Tools** whenever you need targeted **Ping/Loss**, **DNS Benchmark**, or **Traceroute** diagnostics.
6. Tap the **Settings** gear icon (top right) to customize your ping host, refresh interval, custom speed test endpoints, CSV export, or optional ISP lookup.

---

## Navigation Overview

| Tab / Icon | Purpose |
| --- | --- |
| **Dashboard** | Live overview of Wi-Fi, Cellular (Dual-SIM), IP config, throughput, and quick actions |
| **WiFi** | Surrounding Wi-Fi analyzer, channel spectrum chart, LAN scanner, port probe & Wake-on-LAN |
| **Speed** | Multi-stream bandwidth test, bufferbloat grade, radar score & SQLite history |
| **Tools** | Multi-probe Ping/Loss, UDP DNS resolver benchmark & hop-by-hop Traceroute |
| **Settings** (header gear) | Preferences, privacy toggle, custom servers, CSV export & history clearing |
| **About** (header info) | Version info, User Manual shortcut & transparent network activity summary |

---

## Dashboard

The Dashboard updates automatically on your configured refresh interval (default **5s**). Pull down at any time to refresh immediately along with a fresh ping sample.

### Active Link Cards
- **Wi-Fi Link (primary when on Wi-Fi):** Shows RSSI (`dBm`), quality badge (`Excellent / Good / Fair / Poor`), SSID, link speed (`Mbps`), band/frequency, BSSID, and resolved router vendor. Overall health is graded using **Wi-Fi RSSI + ping**.
- **Cellular Link (primary on mobile data, compact secondary card while on Wi-Fi):** Supports **Dual-SIM** with a switcher highlighting your active **DATA** SIM. Displays carrier, `5G SA` / `5G NSA` / `LTE` / `3G` / `2G`, RSRP, band (`B*` for LTE, `n*` for NR), SINR, RSRQ, RSSI, EARFCN/NR-ARFCN, `eNodeB` / `gNodeB` IDs, Sector / NR Cell, PCI, TAC/LAC, and CGI.
- **Neighboring Cells:** Tap **Neighboring Cells** on the cellular card to expand up to 12 nearby LTE/NR cells sorted by strongest RSRP.

### Signal Quality Reference

| Rating | Wi-Fi RSSI | Cellular RSRP |
| --- | --- | --- |
| **Excellent** | `-55 dBm` or better | `-85 dBm` or better |
| **Good** | `-56` to `-70 dBm` | `-86` to `-100 dBm` |
| **Fair** | `-71` to `-85 dBm` | `-101` to `-115 dBm` |
| **Poor** | Below `-85 dBm` | Below `-115 dBm` |

### Live Throughput & Quick Controls
- **Rx / Tx Rate:** Passive device receive and transmit rates via Android `TrafficStats` (consumes zero test data).
- **Mobile Net:** Opens Android's mobile network settings screen.
- **Radio Info:** Attempts to open hidden OEM radio testing menus (Samsung, AOSP, ColorOS/Realme, MediaTek). If blocked by your phone maker, NetPilot either opens the dialer prefilled with `*#*#4636#*#*` or offers standard Mobile Network Settings.
- **Report:** Generates and shares a plain-text diagnostic snapshot for ISP support tickets or troubleshooting logs.

### IP Diagnostics & Hardware Info
- Shows Local IPv4, CIDR subnet mask, IPv6, Gateway, DNS servers, active interface, `CONNECTED` / `METERED` status, VPN tunnel state, and ping sparkline.
- **Tap any IP/value row** (or BSSID, eNodeB/gNodeB, CGI) to copy it straight to your clipboard.
- Expand **Device Hardware Info** for model, board, RAM, OS build, and true CPU ABI.

---

## WiFi Analyzer & LAN Discovery

Use the top segmented toggle inside the **WiFi** tab to switch between **WiFi Analyzer** and **LAN Devices**.

### WiFi Analyzer Tab
- **Connected Wi-Fi Card:** Signal strength meter, **Signal Sweet Spot Finder** sparkline (walk around your home to find the strongest peak), SSID, security rating, frequency, link speed, and vendor.
- **Channel Spectrum Chart:** RSSI-weighted congestion chart across:
  - **2.4 GHz** (`1`, `6`, `11` weighted by signal strength and overlap)
  - **5 GHz** (UNII-1, UNII-2/DFS, UNII-3: `36–64`, `100–112`, `149–161`)
  - **6 GHz** (Wi-Fi 6E channels `1–101`)
  - The lowest-congestion channel is highlighted in **emerald green**.
- **Discovered Networks:** Tap **Scan** to refresh manually. Each access point displays SSID, BSSID, vendor (or `Private MAC` for randomized addresses), channel + width (`20/40/80/160/320 MHz`), Wi-Fi generation (`4/5/6/6E/7`), and parsed security label.

> **Tip:** Android 9+ limits apps to 4 foreground Wi-Fi scans every 2 minutes. When throttled, NetPilot keeps displaying cached results and flags `Android scan throttled` beside the timestamp.

### Security Label Meanings
- **WPA3 / WPA2/WPA3 / WPA2:** Strong modern encryption (green).
- **OWE (Enhanced Open):** Encrypted open network without a password.
- **WPA (Legacy) / WEP (Insecure):** Outdated and weak (red).
- **Open (Unsecured):** No encryption (`[ESS]`); avoid sending sensitive data without a VPN (red).

### LAN Devices Tab
1. Tap **Start LAN Discovery** to sweep the active IPv4 CIDR subnet (capped at 1,022 hosts on large networks). Tap **Cancel Scan** anytime to stop immediately.
2. Each active device displays its IP, reverse hostname (if available), device icon, and ICMP round-trip time (RTT).
3. **Port Audit:** Tap any discovered device to probe **30 common service ports** (FTP, SSH, HTTP/S, SMB, RTSP, MQTT, SSDP, mDNS, Home Assistant `8123`, JetDirect `9100`, Android ADB `5555`, Plex `32400`, etc.).
4. **Custom Ports:** Enter comma-separated ports (e.g. `8096,9000`) and tap **Probe** to test specific services.
5. **Wake-on-LAN (WoL):** Enter a target MAC address (`AA:BB:CC:DD:EE:FF`) and tap **Wake** to broadcast a UDP magic packet on port 9.

---

## Speed Test

Measures true end-to-end bandwidth and latency under load using a native multi-threaded OkHttp engine.

### Test Flow
1. **Idle Ping & Jitter:** Runs a discarded warm-up request (removes DNS/TLS setup delay), followed by 6 measured latency probes.
2. **Download Test:** Runs parallel download streams (`6` on Wi-Fi, `4` on cellular, or `1` in single-stream mode) for 8 seconds while probing loaded latency.
3. **Upload Test:** Runs parallel upload streams (`4` on Wi-Fi, `2` on cellular, or `1` in single-stream mode), excluding the first `500 ms` TCP slow-start window while probing loaded latency.
4. **Results & Rating:** Displays final metrics, radar chart, composite score (`0–100`), and **Bufferbloat** grade.

### Bufferbloat Grades (Loaded Latency)

| Grade | Added Delay Under Load | Real-World Impact |
| --- | --- | --- |
| **A+** | `< 5 ms` | Virtually zero bloat |
| **A** | `< 30 ms` | Smooth gaming and calls under heavy load |
| **B** | `< 60 ms` | Minor spike during saturation |
| **C** | `< 120 ms` | Moderate jitter during video calls |
| **D** | `< 250 ms` | Noticeable lag while downloading/uploading |
| **F** | `250 ms+` | Severe bloat — consider enabling router SQM/QoS |

### Advanced Options & History
- Expand **Advanced Configuration** to toggle **Multi-Connection Streams** (disable to test single-stream ISP throttling) or switch between **Cloudflare Edge** and your custom endpoints.
- Every completed Android test is saved locally in SQLite with network type (`WiFi` + SSID or active SIM + carrier/band), jitter, loaded latencies, server, and optional ISP.
- Filter history by **All / WiFi / Cellular**, delete individual records with the trash icon, or tap **Clear All** (with confirmation).

> **Note:** Speed testing uses native Android OkHttp sockets. On the web preview, testing is disabled to avoid displaying fake random speeds.

---

## Network Tools

Accessible from the **Tools** tab for quick troubleshooting:

- **Live Rx / Tx Strip:** Real-time rate plus cumulative bytes transferred since boot.
- **Ping & Packet Loss:** Runs 6 ICMP probes (falling back to TCP port `443` if ICMP is blocked) against any host/IP or quick presets (Gateway, `1.1.1.1`, `8.8.8.8`, `google.com`). Shows loss %, min/avg/max, jitter, and individual samples.
- **DNS Benchmark:** Sends raw UDP port-53 A-record queries comparing your active network DNS against Cloudflare (`1.1.1.1`), Google DNS (`8.8.8.8`), Quad9 (`9.9.9.9`), and AdGuard DNS (`94.140.14.14`). Fastest resolver is badged; tap any row to copy its IP.
- **Traceroute:** Runs a hop-by-hop TTL sweep (up to 15 hops) showing router IPs, reverse hostnames, and RTT.

---

## Settings & Privacy

Open **Settings** from the header gear icon:

| Setting | Default | What It Controls |
| --- | --- | --- |
| **Dashboard Ping Target** | `1.1.1.1` | Host/IP used for the Dashboard latency sparkline |
| **Telemetry Refresh Interval** | `5s` | Polling rate (`2s`, `5s`, `10s`, `30s`) on Dashboard and Wi-Fi |
| **Haptic Feedback** | On | Subtle vibration on speed test milestones and scale changes |
| **External Public IP / ISP Lookup** | Off | When enabled, Speed tab queries `api.ipify.org` and `ipwho.is` |
| **Custom Speed Test Endpoints** | Blank | Optional HTTPS download and upload URLs replacing Cloudflare |
| **Export History as CSV** | — | Opens the share sheet with full speed test history |
| **Clear Speed History** | — | Permanently deletes saved speed test records |
| **Reset All Settings** | — | Restores every preference to its default value |

### Permissions & Data Handling
- **Precise Location & Phone State** are required solely by Android to access Wi-Fi scan results, BSSIDs, Dual-SIM info, and cell tower metrics.
- NetPilot has **no ads, no analytics SDKs, and no background tracking service**. All settings and speed history stay on your device unless you explicitly share a report or CSV export.

---

## Troubleshooting & FAQ

- **Wi-Fi SSID shows blank or cell metrics are empty:** Make sure **Precise Location** (not Approximate) is granted in Android App Settings, system **Location** toggle is ON, and **Phone State** is allowed.
- **LAN Discovery finds no devices:** Confirm you are connected to Wi-Fi (not cellular) and that your router does not enable **AP/Client Isolation**.
- **Manual Wi-Fi scan says "Android scan throttled":** Wait ~30 seconds or disable *Wi-Fi scan throttling* in Android **Developer Options**.
- **Radio Info opens the dialer instead of a menu:** Your OEM restricts direct launch of `RadioInfo`. Dial `*#*#4636#*#*` manually if supported, or use **Mobile Net**.
- **Speed test fails with an error banner:** Check internet connectivity, VPN rules, or firewall blocks on `speed.cloudflare.com`, or configure custom endpoints in **Settings**.
