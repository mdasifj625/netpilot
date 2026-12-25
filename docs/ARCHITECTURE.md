# NetPilot Architecture & Native Modules

NetPilot uses a layered **MVVM (Model-View-ViewModel)** frontend backed by **5 autolinked local Kotlin Expo Modules**, **Zustand + MMKV** settings, and **SQLite + Drizzle ORM** historical storage.

---

## High-Level Data Flow

```mermaid
flowchart TB
    subgraph UI["Presentation Layer (src/app/ & src/features/*/components/)"]
        Dash["Dashboard (index.tsx)"]
        Wifi["WiFi & LAN (wifi.tsx)"]
        Speed["Speed Test (speed.tsx)"]
        Tools["Network Tools (tools.tsx)"]
        Modals["Settings, About & Manual Modals"]
    end

    subgraph VM["ViewModels & Context"]
        DashVM["useDashboardViewModel"]
        WifiVM["useWifiViewModel"]
        SpeedVM["useSpeedViewModel"]
        Perms["AppPermissionsProvider"]
    end

    subgraph Data["Local Persistence & Pure Logic"]
        Store["useAppStore (Zustand + MMKV)"]
        DB["SQLite (netpilot.db) + Drizzle ORM"]
        Math["networkMath.ts & macVendors.ts"]
        Manual["docs/USER_MANUAL.md → userManual.ts"]
    end

    subgraph Native["Native Android Modules (modules/*/android/)"]
        CellMod["CellularDiagnostics"]
        WifiMod["WifiAnalyzer"]
        LanMod["LanScanner"]
        SpeedMod["NetworkSpeed"]
        IntentMod["NetworkIntent"]
    end

    Dash --> DashVM
    Wifi --> WifiVM
    Speed --> SpeedVM
    Tools --> LanMod
    Tools --> CellMod
    Modals --> Store
    Modals --> DB
    Modals --> Manual

    DashVM --> Perms
    WifiVM --> Perms
    DashVM --> Math
    WifiVM --> Math
    SpeedVM --> Math

    DashVM --> CellMod
    DashVM --> WifiMod
    DashVM --> LanMod
    DashVM --> IntentMod
    WifiVM --> WifiMod
    WifiVM --> LanMod
    SpeedVM --> SpeedMod
    SpeedVM --> DB
    SpeedVM --> Store
```

---

## Directory Layout

```text
netpilot/
├── README.md                      # Project hub linking to all docs/
├── app.json                       # Expo config (dark mode, plugins, minimal permissions)
├── package.json                   # JS deps & scripts
├── tsconfig.json                  # Strict TypeScript config
├── eslint.config.js               # Flat ESLint config
├── scripts/
│   └── sync-manual.mjs            # Syncs docs/USER_MANUAL.md → src/content/userManual.ts
├── plugins/                       # Expo Config Plugins applied during prebuild
│   ├── withAbiSplits.js           # arm64-v8a, armeabi-v7a & universal APK splits
│   ├── withAndroidDisableLint.js  # Disables slow Gradle lint tasks
│   ├── withAndroidSecurity.js     # Disables backup & cleartext HTTP traffic
│   └── withAndroidSigning.js      # Release signing from CI env vars
├── modules/                       # Autolinked local Kotlin Expo Modules
│   ├── cellular-diagnostics/      # Dual-SIM RF, bands, neighbors, IP & TrafficStats
│   ├── wifi-analyzer/             # Wi-Fi scan results, standards & channel widths
│   ├── lan-scanner/               # CIDR sweep, ports, ping, DNS, trace & WoL
│   ├── network-speed/             # OkHttp multi-stream throughput & bufferbloat
│   └── network-intent/            # System settings, OEM RadioInfo & clipboard
├── src/
│   ├── app/                       # Expo Router screens (3 tabs + 4 modals)
│   ├── components/                # AppBackground, ErrorBoundary, MarkdownViewer
│   ├── content/                   # Generated userManual.ts (from docs/USER_MANUAL.md)
│   ├── database/                  # schema.ts, db.ts (migrations), speedHistoryRepo.ts
│   ├── features/                  # dashboard/, wifi/, speed/ ViewModels & components
│   ├── hooks/                     # Shared AppPermissionsProvider context
│   ├── store/                     # Zustand + MMKV persistent settings
│   └── utils/                     # Pure helpers (networkMath, macVendors) & __tests__/
└── docs/                          # All project documentation (ALL_CAPS)
```

---

## State, Persistence & Animations

### Preferences (`src/store/useAppStore.ts`)
Zustand persisted via **MMKV** (`netpilot-settings`; `localStorage` fallback on web), with a `merge` handler so upgraded installs always inherit `DEFAULT_SETTINGS` for newly added keys:

| Key | Default | Purpose |
| --- | --- | --- |
| `pollingIntervalMs` | `5000` | Refresh cadence (`2000` / `5000` / `10000` / `30000`) |
| `enableHaptics` | `true` | Speed test milestone vibrations |
| `enableIspLookup` | `false` | Opt-in public IP/ISP lookup (`api.ipify.org`, `ipwho.is`) |
| `customPingTarget` | `"1.1.1.1"` | Dashboard ping target |
| `selectedServerId` | `"cloudflare-auto"` | `"cloudflare-auto"` or `"custom"` |
| `customDownloadUrl` | `""` | Optional custom download endpoint |
| `customUploadUrl` | `""` | Optional custom upload endpoint |
| `isMultiConnection` | `true` | Multi-stream vs single-stream speed test |

### Speed History (`src/database/`)
SQLite (`netpilot.db`, table `network_history`). `ensureMigrations()` runs idempotent `CREATE TABLE IF NOT EXISTS` and `ALTER TABLE` statements on startup for: `jitter`, `loaded_down_ping`, `loaded_up_ping`, `server`, `isp`, `band`, `is_multi`. All CRUD, SQL-backed pagination (`fetchSpeedTestPage` using `LIMIT`/`OFFSET`/`COUNT(*)` with `all`/`wifi`/`cellular` filters), and CSV export live in `speedHistoryRepo.ts`.

### Animations & UI Safety
- `Speedometer.tsx` uses a fixed non-linear scale (`0–1000 Mbps`) driven by Reanimated `withSpring` physics (`useAnimatedProps` for the arc and `useAnimatedStyle` on an `Animated.View` for GPU-accelerated needle rotation).
- `AppBackground.tsx` runs on Reanimated UI-thread animations.
- Card stagger and metric pulses use RN `Animated` with `useNativeDriver: true` and explicit `.stop()` cleanup.
- `ErrorBoundary.tsx` wraps the root navigation stack.

---

## Native Kotlin Modules Reference

All modules live under `modules/<name>/` and expose strict `NativeModule<Events>` TypeScript wrappers.

### 1. `cellular-diagnostics` (`CellularDiagnostics`)
- **`getCellularDetails(): CellularDiagnosticsData[]`** — Per-SIM radio metrics, `radioTech` (`LTE`/`NR`/`WCDMA`/`GSM`), `isDefaultDataSim`, `isNrNsa`, band (LTE B1–B71 / NR n1–n261), EARFCN/NRARFCN, PCI, TAC/LAC, CID/NCI, CGI. Modem scans are throttled to min 5s.
- **`getNeighborCells(): NeighborCellData[]`** — Up to 12 non-registered neighboring LTE/NR cells sorted by RSRP.
- **`getNetworkDetails(): NetworkDetailsData | null`** — IPv4/IPv6, CIDR prefix, gateway, DNS, interface, `vpnActive`, `isMetered`, `activeTransport`, `supportedAbi` (`Build.SUPPORTED_ABIS`), and `TrafficStats` counters.

### 2. `wifi-analyzer` (`WifiAnalyzer`)
- **`startScan(): boolean`** — Calls `WifiManager.startScan()`; returns `false` when throttled by Android.
- **`getLastScanTimestamp(): number`** — Epoch ms of last accepted scan request.
- **`getScanResults(): WifiScanResult[]`** — SSID, BSSID, RSSI, frequency, capabilities, channel (2.4 / 5 / 6 GHz), `channelWidthMhz`, and Wi-Fi standard (`4/5/6/6E/7`).
- **`getConnectedWifiInfo(): ConnectedWifiInfo | null`** — Active SSID, BSSID, RSSI, frequency, and link speed (Mbps).

### 3. `lan-scanner` (`LanScanner`)
- **`getSubnetCidr(): string | null`** — Active IPv4 CIDR (e.g. `192.168.1.0/24`).
- **`startScan(): boolean` / `stopScan(): boolean`** — Thread-safe (`AtomicBoolean`/`AtomicInteger`) 40-thread ping sweep using regex-validated `ProcessBuilder("ping", ...)` with bounded `waitFor` timeouts (capped at 1,022 hosts). Cleans up active scans and executors in `OnDestroy`. Emits `onDeviceFound`, `onScanProgress`, `onScanFinished`.
- **`scanDevicePorts(ip, customPorts?): Promise<number[]>`** — Probes 30 common ports (or custom `1–65535`).
- **`pingHost(host, count): Promise<PingHostResult>`** — ICMP probes with TCP `443` fallback; returns loss %, min/avg/max, jitter, and samples.
- **`benchmarkDns(domain, servers): Promise<DnsBenchmarkResult[]>`** — Raw UDP port-53 A-record RTT benchmark.
- **`runTraceroute(host, maxHops): Promise<TracerouteHop[]>`** — Hop-by-hop TTL sweep (`1–20`).
- **`sendWakeOnLan(macAddress): boolean`** — Broadcasts a 102-byte UDP magic packet on port 9.

### 4. `network-speed` (`NetworkSpeed`)
- **`startSpeedTest(downloadUrl, uploadUrl, isMulti): boolean`** — Validates `https://` URLs via OkHttp `toHttpUrlOrNull()`, then runs warm-up + 6 ping probes → multi-stream download (`6/4/1` threads, 8s) → multi-stream upload (`4/2/1` threads, 500 ms warm-up + 8s) with concurrent loaded-latency probes. Cloudflare `Origin`/`Referer` headers apply **only** to `speed.cloudflare.com` and `*.cloudflare.com` hosts.
- **`stopSpeedTest(): boolean`** — Flips `AtomicBoolean` and cancels every active OkHttp `Call` (also triggered in `OnDestroy` along with `executor.shutdownNow()`).
- **Events:** `onPingProgress`, `onPingFinished`, `onSpeedTestProgress`, `onSpeedTestFinished`, `onLoadedLatency`, `onSpeedTestError`.

### 5. `network-intent` (`NetworkIntent`)
- **`launchRadioInfoStatus(): "opened" | "dialer_fallback" | "failed"`** — Tries Samsung, AOSP, ColorOS/Realme, and MediaTek hidden radio activities, with dialer prefill fallback (`*#*#4636#*#*`).
- **`launchMobileNetworkSettings(): boolean`** — Tries operator, data roaming, wireless, then general settings.
- **`copyToClipboard(text): boolean`** — Copies via Android `ClipboardManager` (`navigator.clipboard` on web).

---

## Single-Source In-App User Manual

`docs/USER_MANUAL.md` is bundled directly into the app via `scripts/sync-manual.mjs`, which writes `src/content/userManual.ts`. Run `yarn sync:manual` whenever you edit `docs/USER_MANUAL.md` (verified in CI via `yarn verify` / `yarn sync:manual:check`).
