# NetPilot

**NetPilot** (`com.superhero.netpilot`) is a local-only, ad-free Android device and network diagnostics suite built on an **Expo SDK 58 prebuild shell** (`expo-router`, `expo-sqlite`, `expo-location`, config plugins) with **native Kotlin modules** migrating to **pure React Native TurboModules (Codegen)**.

> **Current status:** `v2.0.0` active development on branch `feat/netpilot-v2` — **Stage 1 (Foundation)** is complete and verified; Stages 2–7 are tracked in **[docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md)**.

---

## Core Design Principles

- **Zero fake data in production:** Missing, denied, or OEM-restricted metrics render explicit `Unavailable` states with reasons — never mock carriers, fake SSIDs, or simulated speeds ([ADR-0004](docs/ADR/0004-no-mock-production-fallbacks.md)).
- **Local-only & privacy-first:** No backend, no accounts, no cloud sync, no ads, no analytics, backups disabled (`allowBackup=false`), and cleartext HTTP disabled (`usesCleartextTraffic=false`). Sensitive identifiers (SSID, BSSID, Public IP, Cell ID/CGI, GPS) are excluded by default in exported reports.
- **Honest platform boundaries:** Standard `android.settings.*` intents are resolved via `PackageManager.resolveActivity()` before launch; no arbitrary shell execution, no root dependency, and no claims of app-layer SQLite encryption unless SQLCipher is verified enabled ([ADR-0006](docs/ADR/0006-adb-import-only-no-shell.md), [ADR-0008](docs/ADR/0008-sqlcipher-keystore-evaluation.md)).
- **Instrument-grade UI:** Dark-first matte palette (`#0B0F14` / `#121923` / `#192331` / `#4DA3FF`) plus Light and AMOLED themes, `IBM Plex Sans` + `JetBrains Mono` (`tabular-nums`), zero ambient glows or dot-matrix wallpaper ([docs/UI_UX.md](docs/UI_UX.md), [ADR-0003](docs/ADR/0003-design-system-unslop-graphite.md)).

---

## Navigation & Feature Status

NetPilot uses **5 primary tabs** (`Home`, `Network`, `Device`, `Tools`, `History`) with header access to **Settings** (including **Privacy centre**, **User manual**, and **About**).

| Area | Capabilities | Stage |
| --- | --- | --- |
| **Home** | Executive device/network snapshot, online/monitoring badges, freshness timestamps, quick actions | Stage 1 shell · Stage 6 full |
| **Network** | Dual-SIM LTE/NR cellular & neighbors · Wi-Fi 4–7 analyzer · LAN discovery, ports & WoL · Multi-stream speed & bufferbloat | Stage 3 (Cellular) · Stage 4 (Wi-Fi/Internet) |
| **Device** | Hardware/SoC/RAM/storage/display/Camera2/codecs · Battery diagnostics · Android system info · Sensor Lab (11 featured + catalog) | Stage 2 (HW/Battery/Sys) · Stage 5 (Sensors) |
| **Tools** | Safe Radio & Engineering Centre (`resolveActivity()` matrix) · 20 isolated Developer Toolbox utilities · Read-only ADB guide & importer · Preserved **GPS Speedometer** | Stage 1 (`network-intent`) · Stage 5 (rest) |
| **History** | Network events, speed tests, signal snapshots, monitoring sessions, GPS trips, and JSON/CSV/PDF Report Builder | Stage 6 |
| **Settings & Privacy** | Theme (`Dark` / `AMOLED` / `Light` / `System`), retention (`7 / 30 / 90 / 180 / Indefinite`, default **30 days**), `PRAGMA integrity_check`, honest encryption status | Stage 1 baseline · Stage 6 full |

See the full requirements matrix in **[docs/PRD.md](docs/PRD.md)** and milestone checklist in **[docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md)**.

---

## Tech Stack

- **Runtime:** Expo SDK `58` (prebuild/dev-client, no Expo Go), React Native `0.88.2`, React `19.3`, TypeScript (`strict: true`), Android `minSdkVersion 26` / `compileSdkVersion 37` / `targetSdkVersion 37`
- **Native Modules:** Pure Kotlin React Native TurboModules via Codegen (`modules/network-intent` migrated in Stage 1; remaining modules migrating in Stages 2–6 — see [ADR-0001](docs/ADR/0001-expo-shell-with-pure-turbomodules.md))
- **State & Persistence:** Zustand + MMKV (`netpilot-settings`), SQLite (`netpilot.db`) + Drizzle ORM with `PRAGMA foreign_keys = ON`, `WAL`, and versioned `PRAGMA user_version` migrations across 14 tables ([docs/DATABASE.md](docs/DATABASE.md))
- **UI & Charts:** Custom `src/design-system/` (14 required reusable components), `IBM Plex Sans`, `JetBrains Mono`, `lucide-react-native`, `react-native-svg`
- **Quality & Testing:** ESLint, Prettier, `ktlint`, Android Lint (enabled), Jest + React Native Testing Library (`v14`), `node --test`, Kotlin JUnit

---

## Quick Start

### Prerequisites
- **Node.js `22+`** and **Yarn `1.22+`**
- **OpenJDK `17`**
- **Android SDK** (`platform-tools` / `adb`, `build-tools 37.0.0`, Platform `37`)

### Install & Run

```bash
git clone https://github.com/mdasifj625/netpilot.git
cd netpilot
yarn install
yarn prebuild          # Regenerates /android cleanly (never edit /android manually)
yarn android:dev       # Fast incremental arm64-v8a debug build & install
```

For daily JS-only development against an installed dev client:

```bash
yarn android           # Runs adb reverse tcp:8081 + Expo Metro on localhost
```

*(For `x86_64` emulators use `yarn android:emu`. Run `yarn web` only for UI shell previews — native Android APIs display explicit unavailable states.)*

### Common Scripts

| Command | Purpose |
| --- | --- |
| `yarn start` | Start Metro bundler on localhost |
| `yarn android` | Reverse port `8081` and open Expo on Android |
| `yarn android:dev` | Incremental `arm64-v8a` native debug build |
| `yarn android:release` | Build `armeabi-v7a`, `arm64-v8a`, and universal release APKs |
| `yarn prebuild` | Cleanly regenerate `/android` from `app.json` and `plugins/` |
| `yarn docs:sync` | Sync `docs/USER_MANUAL.md` into `src/content/userManual.ts` |
| `yarn lint` | Run ESLint + `ktlint` |
| `yarn format` / `yarn format:check` | Format or verify Prettier + Kotlin formatting |
| `yarn test` | Run `node --test` utils suite and Jest + RNTL tests |
| `yarn test:native` | Run Kotlin JUnit tests + Android Lint (`lintDebug`) |
| `yarn verify` | Full CI gate (`docs:sync` drift, `typecheck`, `lint`, `format:check`, `test`) |
| `yarn logs` | Stream filtered `adb logcat` for all NetPilot native modules |

---

## Repository Structure

```text
netpilot/
├── src/
│   ├── app/                 # Thin Expo Router routes (5 tabs + stack/modal screens)
│   ├── design-system/       # Theme tokens, ThemeProvider, 14 reusable components + tests
│   ├── features/            # Feature ViewModels, domain logic, and components
│   ├── infrastructure/      # Unified netpilot.db, migrations, retention, restore validator
│   └── shared/              # Discriminated NativeResult types, formatters, error sanitizers
├── modules/                 # Local Kotlin native modules (TurboModules via Codegen)
├── plugins/                 # Expo config plugins (security, signing, ABI splits)
├── docs/                    # Project specs, ADRs, status, user manual, dev guides
├── AGENTS.md                # Repository engineering rules & checkpoint protocol
└── scripts/sync-manual.mjs  # Single-source bundler for docs/USER_MANUAL.md
```

---

## Documentation Hub

### Product, Status & Architecture
| Document | Contents |
| --- | --- |
| **[PROJECT_STATUS.md](docs/PROJECT_STATUS.md)** | Completed/in-progress/planned stages, exact test & build logs, pending hardware checks |
| **[PRD.md](docs/PRD.md)** | Product vision, non-goals, full Requirements Traceability Matrix & Definition of Done |
| **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** | 5-tab layered architecture, Mermaid data-flow diagram, TurboModule migration table |
| **[DATABASE.md](docs/DATABASE.md)** | `netpilot.db` 14-table ERD, versioned migrations, 30-day retention, backup validation |
| **[UI_UX.md](docs/UI_UX.md)** | Anti-slop rules, Dark/AMOLED/Light tokens, typography, 14 reusable components, a11y |
| **[ANDROID_NATIVE.md](docs/ANDROID_NATIVE.md)** | Pure Kotlin TurboModule specs, API guards, lifecycle cleanup, and migration table |
| **[AGENTS.md](AGENTS.md)** | Mandatory engineering rules, folder boundaries, stage checkpoint protocol |

### Architecture Decision Records (`docs/ADR/`)
- [ADR-0001](docs/ADR/0001-expo-shell-with-pure-turbomodules.md) — Expo SDK 58 prebuild shell with pure Kotlin TurboModules
- [ADR-0002](docs/ADR/0002-sqlite-versioned-migrations.md) — Unified `netpilot.db` with `PRAGMA user_version` migrations
- [ADR-0003](docs/ADR/0003-design-system-unslop-graphite.md) — `heydamir/unslop` matte design system & Section 20 palette
- [ADR-0004](docs/ADR/0004-no-mock-production-fallbacks.md) — Zero mock or fabricated data in production & web builds
- [ADR-0005](docs/ADR/0005-preserving-gps-motion-under-tools.md) — Preserving GPS Speedometer under `Tools` & `History`
- [ADR-0006](docs/ADR/0006-adb-import-only-no-shell.md) — Advanced Access & ADB: read-only docs & validated import only
- [ADR-0007](docs/ADR/0007-phased-v21-heatmap-v22-pcap.md) — Phased scope deferring Wi-Fi heatmap (`v2.1`) and VPN capture (`v2.2`)
- [ADR-0008](docs/ADR/0008-sqlcipher-keystore-evaluation.md) — SQLCipher & Android Keystore honest evaluation

### Guides, Security & Community
| Document | Contents |
| --- | --- |
| **[USER_MANUAL.md](docs/USER_MANUAL.md)** | End-user guide *(synced directly into the in-app manual via `yarn docs:sync`)* |
| **[DEVELOPMENT.md](docs/DEVELOPMENT.md)** | Setup, scripts, testing, `adb logcat` debugging, CI/CD & release signing |
| **[SECURITY.md](docs/SECURITY.md)** | Supported versions & private vulnerability disclosure |
| **[CONTRIBUTING.md](docs/CONTRIBUTING.md)** | PR workflow, coding standards & contribution guidelines |
| **[CODE_OF_CONDUCT.md](docs/CODE_OF_CONDUCT.md)** | Community standards (Contributor Covenant 2.1) |

*Planned docs added in upcoming stages: `PERMISSIONS.md`, `TESTING.md`, `COMPATIBILITY.md`, `MONITORING.md`, `SPEED_TEST.md`, `PERFORMANCE.md`, and `BUILD_RELEASE.md`.*

---

## License

Released under the **[MIT License](LICENSE)**.
