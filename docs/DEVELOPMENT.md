# Development, Testing & Release Guide

Everything needed to set up, build, test, debug, and release NetPilot.

---

## Prerequisites

- **Node.js `22+`** (required for `yarn test` via Node's built-in test runner)
- **Yarn `1.22+`**
- **JDK `17`** (for Android `compileSdk 37` / `targetSdk 37`)
- **Android SDK** (`platform-tools` / `adb`, `build-tools 37.0.0`, Platform 37)
- **Android Studio** is optional — VS Code + terminal is sufficient.

---

## Local Setup

```bash
git clone https://github.com/mdasifj625/netpilot.git
cd netpilot
yarn install
npx expo prebuild --platform android --no-install --clean
npx expo run:android
```

> **Note:** `/android` is generated and gitignored. Make native changes in `modules/` or config plugins in `plugins/`, never directly inside `/android`. Keep `expo-system-ui` installed because `app.json` sets `"userInterfaceStyle": "dark"`.

For subsequent JS-only sessions, run `yarn dev` (`expo start --dev-client`) or `yarn start`. For a limited UI preview without native Kotlin modules, run `yarn web`.

---

## Yarn Scripts

| Script | Purpose |
| --- | --- |
| `yarn start` / `yarn dev` | Start Expo Metro bundler |
| `yarn android` | Compile and run Android debug build (`arm64-v8a` default) |
| `yarn android:emu` | Compile and run Android debug build for `x86_64` emulators |
| `yarn android:release` | Compile and install Android release build |
| `yarn apk:release` | Build `armeabi-v7a`, `arm64-v8a` & universal release APKs via Gradle |
| `yarn web` | Run web preview (mock telemetry, no native speed engine) |
| `yarn prebuild` / `yarn prebuild:clean` | Generate Android native project (`--platform android`) |
| `yarn docs:sync` | Regenerate `src/content/userManual.ts` from `docs/USER_MANUAL.md` |
| `yarn typecheck` | Run strict `tsc --noEmit` |
| `yarn test` | Run unit tests via `node --test src/utils/__tests__/*.test.ts` |
| `yarn lint` | Read-only check: `typecheck` + `eslint` + `ktlint` |
| `yarn lint:js:fix` | Auto-fix ESLint issues in `src/` |
| `yarn format` | Format TS/TSX/JS/JSON/MJS (Prettier) and Kotlin (`ktlint -F`) |
| `yarn format:check` | Read-only Prettier + `ktlint` check |
| `yarn verify` | Full CI gate (`docs:sync` drift check + `typecheck` + `lint` + `format:check` + `test`) |
| `yarn fix` | Auto-sync manual, fix ESLint, and format JS/TS/Kotlin |
| `yarn logs` | Stream filtered `adb logcat` for all NetPilot Kotlin modules |
| `yarn clean` | Remove `.expo`, `dist`, `android/app/build`, `modules/*/android/build`, and `ios` caches |

---

## Testing & Code Quality

NetPilot uses **Node.js 22's built-in test runner** with zero extra test dependencies:

- `src/utils/__tests__/networkMath.test.ts` — sentinel filtering, Wi-Fi security parsing, LTE/NR tower IDs, subnet/bytes formatting, link health, speed & bufferbloat grading, RSSI-weighted channel scoring.
- `src/utils/__tests__/macVendors.test.ts` — OUI manufacturer lookup and randomized MAC detection.

`tsconfig.json` excludes `src/**/__tests__/**` so Node `.ts` test imports do not require `@types/node` in the Expo app.

Before opening a PR, run:

```bash
yarn verify
```

To auto-sync the manual, fix ESLint issues, and format all JS/TS/Kotlin files:

```bash
yarn fix
```

---

## Debugging Native Kotlin Logs

Metro shows JS logs only. To view native Kotlin logs:

```bash
# Everything from NetPilot
adb logcat --pid=$(adb shell pidof -s com.superhero.netpilot)

# Filter by module tags
adb logcat *:S CellularDiagnostics:D WifiAnalyzer:D LanScanner:D NetworkSpeed:D NetPilotIntent:D
```

---

## CI/CD & Automated Releases

### CI (`.github/workflows/ci.yml`)
Runs on every push and PR to `main`: `yarn install --frozen-lockfile` and `yarn verify` (`docs:sync` drift check, `typecheck`, `eslint`, `ktlint`, `prettier --check`, and `yarn test`).

### Release Pipeline (`.github/workflows/release.yml`)
Triggered on `v*` tags (or manually via `workflow_dispatch`). `plugins/withAbiSplits.js` configures `armeabi-v7a` and `arm64-v8a` only (skipping `x86`/`x86_64` to cut build times in half), emitting **3 APKs** with ProGuard/R8 shrinking enabled:
- `NetPilot-<version>.apk` (Universal)
- `NetPilot-armeabi-v7a-<version>.apk`
- `NetPilot-arm64-v8a-<version>.apk`

### Release Signing Secrets
Configure these 4 GitHub Actions secrets for `plugins/withAndroidSigning.js`:
- `KEYSTORE_BASE64`
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

When `CI=true`, missing secrets fail the release build loudly instead of falling back to `debug.keystore`. Any temporary `android/app/keystore.jks` is removed in an `if: always()` step.

To generate a fresh keystore locally, run `./generate_keystore.sh`, upload the 4 values to GitHub Secrets, and move the keystore to a secure password manager.

### Release Checklist
1. Confirm `main` is green in CI.
2. Bump `version` in `package.json` and `app.json`.
3. Update `docs/USER_MANUAL.md` if user-facing behavior changed and run `yarn docs:sync`.
4. Commit, tag, and push:
   ```bash
   git tag -a v<version> -m "NetPilot v<version>" && git push origin main v<version>
   ```
5. Verify all 3 APKs attach to the GitHub Release and inspect signatures (`apksigner verify --print-certs <apk>`).
