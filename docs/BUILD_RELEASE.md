# Build & Release Guide

NetPilot uses an **Expo SDK 58 prebuild shell** (`app.json` + `plugins/`). **Never edit `/android` manually**—regenerate it cleanly with `yarn prebuild`.

## App Variants (Side-by-Side Install)

| Variant | Application ID | Version | Launcher Name | Signing |
| --- | --- | --- | --- | --- |
| Debug (`APP_VARIANT=development`) | `com.superhero.netpilot.dev` | `2.0.0-dev` | **NetPilot Dev** | `signingConfigs.debug` |
| Release | `com.superhero.netpilot` | `2.0.0` | **NetPilot** | `signingConfigs.release` |

Configured via `plugins/withAndroidDebugVariant.js` and `plugins/withAndroidSigning.js`.

## Prerequisites

- Node.js `22+`, Yarn `1.22+`
- OpenJDK `17`
- Android SDK (`build-tools 37.0.0`, Platform `37`, `platform-tools`)

## Debug Build

```bash
yarn prebuild
cd android
./gradlew --no-daemon --console=plain \
  -Pkotlin.compiler.execution.strategy=in-process \
  :react-native-worklets:generateCodegenArtifactsFromSchema \
  :app:assembleDebug
```

> **Note:** Passing `:react-native-worklets:generateCodegenArtifactsFromSchema` before `:app:assembleDebug` avoids an RN `0.88` CMake ordering race on clean prebuilds.

## Release Build

```bash
yarn android:release
```

Produces ABI-split APKs (`armeabi-v7a`, `arm64-v8a`, universal) when release signing credentials are configured in the environment.

## Pre-Release Checklist

- [ ] `yarn verify` passes (0 TS, ESLint, ktlint, Prettier, unit, and Jest failures)
- [ ] `yarn test:native` passes across all 8 modules
- [ ] `docs/USER_MANUAL.md` synced (`yarn docs:sync`)
- [ ] `docs/PROJECT_STATUS.md` updated with exact build/test outcomes
- [ ] No fake/mock data in production paths
- [ ] Physical device smoke test completed on Android 12+ and dual-SIM hardware
