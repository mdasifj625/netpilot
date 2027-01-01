# NetPilot Project Status

> Single source of truth for current `v2.0.0` milestone status. Only executed and verified checks are marked passing.

**Branch:** `feat/netpilot-v2` (branched from `main` @ `v1.5.0` `89ed874`)  
**Current Stage:** **All Stages 1–7 Complete** (`v2.0.0` ready for physical device QA & merge)  
**App ID:** `com.superhero.netpilot` (release) / `com.superhero.netpilot.dev` (**NetPilot Dev** debug)  
**SDK:** `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`  
**Environment:** Node `v22.22.3`, OpenJDK `17.0.21.1`, Android SDK `34–37.0`, Build Tools `37.0.0`, Gradle `9.4.1`, Kotlin `2.2.10`, no ADB device attached, Maestro CLI not installed.

---

## Stage Summary

| Stage | Scope | Status |
| --- | --- | --- |
| **Stage 1 — Foundation** | Expo SDK 58 shell, `netpilot.db` (14 tables), `unslop` design system + 14 components, 5-tab shell, zero-mock cleanup, `network-intent` TurboModule | Complete (`22a34d8`) |
| **Stage 2 — Device Info** | `device-diagnostics` TurboModule, modular `Hardware / Battery / System` panels, side-by-side `NetPilot Dev` variant, signing fix | Complete (`7d9fcbe`) |
| **Stage 3 — Cellular** | `cellular-diagnostics` TurboModule (dual-SIM LTE/NR, `SS-*`/`CSI-*`, `CQI`/`TA`/BW, `n78`/`n77` fix, stale flags), dial codes, unslopped core screens | Complete (`c7b7107`, `1a898e4`, `9db842d`) |
| **Stage 4 — Wi-Fi & Internet** | `wifi-analyzer`, `lan-scanner`, `network-speed` pure TurboModules, ICMP vs TCP separation, 8 s / 250 MB HTTPS caps, WCAG AA contrast audit | Complete (`ee05c67`, `b44b1f9`, `c077d66`) |
| **Stage 5 — Sensors & Dev Tools** | `sensor-lab` TurboModule (11 featured + catalog, ~10 Hz), 20 offline Dev Toolbox utilities, read-only ADB guide & 100 KB Zod importer | Complete (`a3300a9`) |
| **Stage 6 — Monitoring & Reporting** | `network-monitor` TurboModule (`NetworkCallback`), `Report Builder` (`JSON`/`CSV`/`HTML`, redaction ON by default), upgraded `History` tab, custom Radio info modal | Complete (`81a88e3`) |
| **Stage 7 — Hardening & Polish** | 12 Maestro E2E flows, lean consolidated docs synced with code, `1 Gbps` tapered-needle `SignalGauge`, simplified `Tools` tab, unslopped `GPS Speedometer` (`HUD` in nav bar) & dead `Speedometer.tsx` removed | Complete (`caddc89`, `d00c008`, `ef9d18b`, `c07439f`, `72a67fa`, `7a461dc`) |

---

## Native TurboModules (8/8 Pure Kotlin Codegen)

All 8 local modules under `modules/*` are pure React Native TurboModules with zero `expo-modules-core` dependency:

- `network-intent` (`IntentCatalogTest` **4/4**)
- `device-diagnostics` (`DeviceMetricsMathTest` **3/3**)
- `cellular-diagnostics` (`CellularMathTest` **6/6**, `0` `MissingPermission` lint errors)
- `wifi-analyzer` (`WifiMathTest` **4/4**, 1 `CoarseLocation` library hint)
- `lan-scanner` (`LanMathTest` **5/5**, Lint: `No issues found.`)
- `network-speed` (`SpeedMathTest` **4/4**, Lint: `0` errors, `2` minor warnings)
- `sensor-lab` (`SensorMathTest` **4/4**, Lint: `No issues found.`)
- `network-monitor` (`MonitorEventMathTest` **2/2**, Lint: `No issues found.`)

---

## Latest Verification Results

- `yarn format && yarn verify` — **PASSED** (exit 0):
  - `yarn docs:sync` drift check (`docs/USER_MANUAL.md` ↔ `src/content/userManual.ts`)
  - `tsc --noEmit` (0 errors), `eslint src` (0 errors), `ktlint` (0 errors), `prettier --check` clean
  - `node --test src/utils/__tests__/*.test.ts` — **26/26 passed** (13 suites)
  - `jest` + RNTL v14 — **23/23 passed** (6 suites: `database`, `components`, `device`, `cellular`, `devTools`, `reportBuilder`)
- Last full Android debug build (`:app:assembleDebug` in Stage 3) — **BUILD SUCCESSFUL in 6m 9s**.

---

## Honest Limitations & Pending Checks

- **No physical Android device attached** in this environment: live dual-SIM LTE/5G NR, Wi-Fi 6/6E/7 `TransportInfo`, LAN sweeps, speed test throughput, Sensor Lab ~10 Hz, `NetworkCallback` transitions, Reanimated `MotionGauge` smoothness, and Dark/AMOLED/Light visual checks remain pending (checklist in [DEVELOPMENT.md](DEVELOPMENT.md)).
- **Maestro CLI not installed:** 12 flows are authored under `maestro/`; execution pending (`maestro test maestro/`).
- **Ordinary SQLite (`netpilot.db`)** uses Android OS FBE rather than app-layer SQLCipher ([ADR-0008](ADR/0008-sqlcipher-keystore-evaluation.md)).
- **Monitoring scope:** `NetPilotNetworkMonitor` runs foreground event-driven while the app process is alive; persistent `WorkManager` / opt-in foreground service monitoring is deferred post-`v2.0.0`.
- **Cellular lint:** Remaining `[NewApi]` items cover API 28/29 telephony APIs under `minSdk 26`.

---

## Post-v2.0 Roadmap

- `v2.1` — Wi-Fi heatmap / floorplan mapper
- `v2.2` — PCAPdroid-style local VPN packet capture
