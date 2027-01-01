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

## 5. Release Process (Automated via GitHub Actions)

`.github/workflows/release.yml` triggers automatically on any pushed tag matching `v*` (or manual `workflow_dispatch`).

### Step-by-Step Release Checklist

1. **Bump version:** Update `version` in `package.json` and `expo.version` in `app.json` (and `expo.android.versionCode` if distributing store/upgrade builds).
2. **Update `CHANGELOG.md`:** Add a matching section at the top using the exact heading format:
   ```markdown
   ## [X.Y.Z] — YYYY-MM-DD
   ```
   *(The workflow matches `## [X.Y.Z]` literally using `package.json`'s `version`.)*
3. **Sync manual & docs:** If user-facing behavior changed, update `docs/USER_MANUAL.md`, run `yarn docs:sync`, and update `docs/PROJECT_STATUS.md`.
4. **Verify locally:**
   ```bash
   yarn format && yarn verify
   yarn test:native   # when Kotlin modules changed
   ```
5. **Merge, tag, and push:**
   ```bash
   git checkout main
   git merge --no-ff feat/<branch> -m "release: NetPilot vX.Y.Z"
   git tag -a vX.Y.Z -m "NetPilot vX.Y.Z"
   git push origin main --tags
   ```

### What GitHub Actions Does Automatically

1. Checks out code, sets up Java 17 & Node 22, installs deps (`yarn install --frozen-lockfile`).
2. Runs `npx expo prebuild --platform android --no-install`.
3. Runs `./gradlew :react-native-worklets:generateCodegenArtifactsFromSchema assembleRelease` with signing secrets (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) and cleans up `keystore.jks` afterward.
4. Organizes universal, `armeabi-v7a`, and `arm64-v8a` APKs and uploads them as build artifacts (30-day retention).
5. Extracts the matching `## [VERSION]` section from `CHANGELOG.md` into `release-notes.md` (falls back to GitHub's `generate_release_notes: true` if no matching section is found).
6. Publishes the GitHub Release with all APKs attached.

### Release Signing & Keystore Setup

- Generate a **PKCS12** release keystore with `./generate_keystore.sh` (uses one shared 24-byte random password for both store and key, refuses to overwrite an existing `netpilot.keystore`, sets `chmod 600`).
- **Never commit or push** `netpilot.keystore` (`*.keystore`) or `keystore-credentials.txt` — both are gitignored. Back up `netpilot.keystore` and its password in a password manager / encrypted storage forever so future APKs can update existing installs in place.
- Store the 4 values from `keystore-credentials.txt` **only** in **GitHub → Settings → Secrets and variables → Actions**:
  - `KEYSTORE_BASE64` (single-line base64 of `netpilot.keystore`)
  - `KEY_ALIAS` (`netpilot_alias`)
  - `KEY_PASSWORD`
  - `KEYSTORE_PASSWORD`
- Delete the plaintext `keystore-credentials.txt` once copied and backed up.
- **Updating secrets without a new tag:** If a release workflow fails on signing, update the 4 secrets in GitHub and click **Re-run all jobs** on that tag's workflow run — no new commit or tag is required.
- *Upgrade note (`v1.5.0` → `v2.0.0`):* `v1.5.0` was signed with `debug.keystore` due to an older regex bug in `plugins/withAndroidSigning.js` (fixed in `v2.0.0`). Users upgrading from `v1.5.0` must uninstall it once before installing `v2.0.0`; all subsequent releases upgrade in place.

### Hardware Verification Checklist

- [ ] Dual-SIM LTE/5G NR freshness, Wi-Fi 6/6E/7 `TransportInfo`, LAN ICMP vs TCP separation
- [ ] 1 Gbps speed test gauge & caps, Sensor Lab ~10 Hz + unregister, `NetworkCallback` transitions
- [ ] GPS Speedometer & HUD mirror, Dark/AMOLED/Light contrast & font scaling
- [ ] `maestro test maestro/` passes on target device
