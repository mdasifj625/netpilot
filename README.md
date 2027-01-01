# NetPilot

**NetPilot** (`com.superhero.netpilot`) is a local-only, ad-free Android device and network diagnostics suite built on an **Expo SDK 58 prebuild shell** (`expo-router`, `expo-sqlite`, `expo-location`, config plugins) with **8 pure React Native Kotlin TurboModules via Codegen**.

> **Status:** `v2.0.0` — **All Stages 1–7 complete** on branch `feat/netpilot-v2`. Debug builds install side-by-side as **`NetPilot Dev`** (`com.superhero.netpilot.dev`). See **[docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md)**.

---

## Core Principles

- **Zero fake data:** Missing, denied, or OEM-restricted metrics render explicit `Unavailable` states with reasons ([ADR-0004](docs/ADR/0004-no-mock-production-fallbacks.md)).
- **Local-only & privacy-first:** No backend, accounts, cloud sync, ads, or analytics; `allowBackup="false"`, `usesCleartextTraffic="false"`. Report exports redact SSID, BSSID, Public IP, Cell ID/CGI, and GPS by default.
- **Honest platform boundaries:** Standard `android.settings.*` intents are validated via `PackageManager.resolveActivity()`; zero shell execution, zero root dependency, honest JWT (local decode only) & SQLite/FBE disclaimers.
- **Instrument-grade matte UI:** `unslop` Dark (`#0B0F14` / `#121923` / `#192331`), AMOLED, and Light themes with verified WCAG AA (`>= 4.5:1`) contrast, `IBM Plex Sans` + `JetBrains Mono` (`tabular-nums`), and `11sp` floor ([docs/UI_UX.md](docs/UI_UX.md)).

---

## What's Inside (5 Tabs + Settings)

| Tab | Capabilities |
| --- | --- |
| **Home** | 2×2 vitals console, dual-SIM active data shortcut, **Radio info** bar with custom info dialog, 2×2 system snapshot, paired quick actions |
| **Network** | Dual-SIM LTE/5G NR cellular & neighbors · Wi-Fi 4–7 analyzer · LAN scanner (ICMP vs TCP separation), ports, DNS, traceroute & WoL · **1 Gbps** speed test (9-point non-linear gauge, bufferbloat, 8 s / 250 MB HTTPS caps) |
| **Device** | Compact Hardware/SoC/RAM/storage/display/Camera2/Widevine · 2×2 Battery diagnostics · Android System & features · **Sensor Lab** (11 featured + catalog, ~10 Hz) |
| **Tools** | **GPS Speedometer** (Reanimated spring gauge, 5 modes, HUD mirror in nav bar, GPX/CSV) · **Developer Toolbox** (20 offline tools) · **ADB Guide** (read-only copy + 100 KB Zod importer) · Grouped **Radio & settings** (`Notes` toggle) · Collapsible **Diagnostic dial codes** |
| **History** | Live `NetworkCallback` event log, saved test/trip counts, **Diagnostic Report Builder** (`JSON` / `CSV` / `HTML`, redaction ON by default) |
| **Settings & Privacy** | Theme switcher, retention (`7 / 30 / 90 / 180 / Indefinite`, default **30 days**), `PRAGMA integrity_check`, Zod restore (10 MB cap), User Manual, About |

---

## Quick Start

```bash
yarn install
yarn prebuild          # Regenerates /android cleanly (never edit /android manually)
yarn android:dev       # Incremental arm64-v8a debug build (NetPilot Dev)
yarn android           # Daily JS dev: adb reverse tcp:8081 + Expo Metro
```

### Key Scripts

| Command | Purpose |
| --- | --- |
| `yarn verify` | Full CI gate (`docs:sync` drift, `typecheck`, `lint`, `format:check`, `node --test`, Jest) |
| `yarn test:native` | Kotlin JUnit tests + Android Lint (`lintDebug`) across all 8 pure TurboModules |
| `yarn format` | Format TS/TSX/JS/JSON (Prettier) and Kotlin (`ktlint -F`) |
| `yarn docs:sync` | Sync `docs/USER_MANUAL.md` → `src/content/userManual.ts` |
| `yarn android:release` | Build ABI-split release APKs |

---

## Documentation

All documentation is kept intentionally lean and synced with the codebase:

| Document | Purpose |
| --- | --- |
| [docs/USER_MANUAL.md](docs/USER_MANUAL.md) | Complete end-user guide (synced into the in-app manual) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layering, all 8 TurboModules, `netpilot.db` (14 tables), speed test policy, monitoring, performance & API 26–37 compatibility |
| [docs/UI_UX.md](docs/UI_UX.md) | Design system tokens, themes, 14 components, typography & accessibility |
| [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) | Security posture, redaction, honest disclaimers, runtime permissions & vulnerability reporting |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Setup, variants, build/release, all JS/Kotlin tests, 12 Maestro flows & hardware checklist |
| [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) | Current milestone status, exact test results & honest limitations |
| [docs/ADR/](docs/ADR/) | Architecture Decision Records (`0001`–`0008`) |
