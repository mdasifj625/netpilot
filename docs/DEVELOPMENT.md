# Development, Build & Testing Guide

NetPilot uses an **Expo SDK 58 prebuild shell** (`app.json` + `plugins/`). **Never edit `/android` manually**—always regenerate cleanly with `yarn prebuild`.

---

## 1. Prerequisites

- **Node.js `22+`** and **Yarn `1.22+`**
- **OpenJDK `17`**
- **Android SDK** (`platform-tools` / `adb`, `build-tools 37.0.0`, Platform `37`)

---

## 2. Side-by-Side App Variants

| Variant | Application ID | Version | Launcher Name | Signing |
| --- | --- | --- | --- | --- |
| Debug (`APP_VARIANT=development`) | `com.superhero.netpilot.dev` | `2.0.0-dev` | **NetPilot Dev** | `signingConfigs.debug` |
| Release | `com.superhero.netpilot` | `2.0.0` | **NetPilot** | `signingConfigs.release` |

Configured via `plugins/withAndroidDebugVariant.js` and `plugins/withAndroidSigning.js`.

---

## 3. Common Commands

| Command | Purpose |
| --- | --- |
| `yarn install` | Install JS dependencies & link local TurboModules |
| `yarn prebuild` | Cleanly regenerate `/android` from `app.json` and `plugins/` |
| `yarn android:dev` | Incremental `arm64-v8a` debug build & install |
| `yarn android` | `adb reverse tcp:8081` + Expo Metro on localhost |
| `yarn android:release` | Build ABI-split release APKs (`armeabi-v7a`, `arm64-v8a`, universal) |
| `yarn docs:sync` | Sync `docs/USER_MANUAL.md` → `src/content/userManual.ts` |
| `yarn format` | Run Prettier + `ktlint -F` |
| `yarn verify` | Full CI gate (`docs:sync` drift, `typecheck`, `lint`, `format:check`, `test`) |
| `yarn test:native` | Kotlin JUnit tests + Android Lint (`lintDebug`) across all 8 modules |
| `yarn logs` | Stream filtered `adb logcat` for NetPilot native modules |

### Clean Debug Build Note (RN `0.88`)

On a completely clean `yarn prebuild`, pass `:react-native-worklets:generateCodegenArtifactsFromSchema` before `:app:assembleDebug` to avoid an RN `0.88` CMake task-ordering race:

```bash
yarn prebuild
cd android
./gradlew --no-daemon --console=plain \
  -Pkotlin.compiler.execution.strategy=in-process \
  :react-native-worklets:generateCodegenArtifactsFromSchema \
  :app:assembleDebug
```

---

## 4. Test Suites & Quality Gates

Android Lint **must remain enabled** (never re-introduce `withAndroidDisableLint.js`).

- **`node --test` (13 suites, 26 tests):** `macVendors`, `motionMath`, `networkMath`.
- **Jest + RNTL v14 (6 suites, 23 tests):** `database`, `components`, `device`, `cellular`, `devTools`, `reportBuilder`.
- **Kotlin JUnit (8/8 modules, 32 tests total):**
  - `IntentCatalogTest` (`network-intent`) — **4/4**
  - `DeviceMetricsMathTest` (`device-diagnostics`) — **3/3**
  - `CellularMathTest` (`cellular-diagnostics`) — **6/6**
  - `WifiMathTest` (`wifi-analyzer`) — **4/4**
  - `LanMathTest` (`lan-scanner`) — **5/5**
  - `SpeedMathTest` (`network-speed`) — **4/4**
  - `SensorMathTest` (`sensor-lab`) — **4/4**
  - `MonitorEventMathTest` (`network-monitor`) — **2/2**

### Maestro E2E Flows (12 Flows)

Located in `maestro/01_launch_and_tabs.yaml` through `maestro/12_settings_and_themes.yaml`. Run on an attached device or emulator with:

```bash
maestro test maestro/
```

---

## 5. Pre-Release & Hardware Checklist

- [ ] `yarn verify` passes (0 TS, ESLint, ktlint, Prettier, unit, Jest failures)
- [ ] `yarn test:native` passes across all 8 modules
- [ ] `docs/USER_MANUAL.md` synced via `yarn docs:sync`
- [ ] Physical device checks: dual-SIM LTE/5G NR freshness, Wi-Fi 6/6E/7 `TransportInfo`, LAN ICMP vs TCP separation, 1 Gbps speed test gauge & caps, Sensor Lab ~10 Hz + unregister, `NetworkCallback` transitions, GPS Speedometer & HUD mirror, Dark/AMOLED/Light contrast & font scaling
- [ ] `maestro test maestro/` passes on target device
