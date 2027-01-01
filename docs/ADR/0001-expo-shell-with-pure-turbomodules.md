# ADR-0001: Expo SDK 58 Prebuild Shell with Pure React Native Kotlin TurboModules

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** `docs/upgrade.md` Section 3 allows Expo prebuild/development-build tooling (never Expo Go) and prefers React Native New Architecture / TurboModules where practical. NetPilot `v1.5.0` uses Expo SDK 58 (`expo-router`, `expo-sqlite`, `expo-location`, `expo-system-ui`, `expo-haptics`, `expo-keep-awake`, config plugins) with 5 local `expo-modules-core` Kotlin modules. During architecture review, the team decided to rewrite all 5 existing modules and implement all 3 new modules as **pure React Native TurboModules via Codegen** while keeping the Expo prebuild shell.
- **Decision:**
  1. Keep Expo SDK 58 prebuild/dev-build tooling and first-party Expo packages (`expo-router`, `expo-sqlite`, `expo-location`, `expo-print`, `expo-camera`, config plugins).
  2. Author all local native modules under `modules/*` as **pure React Native TurboModules** using `codegenConfig` in each module's `package.json`, TypeScript `Native*Spec.ts` specs, and Kotlin `BaseReactPackage` / `Native*Spec` subclasses.
  3. Do not depend on `expo-modules-core` in local `modules/*` code.
  4. Autolink local TurboModules via root `package.json` (`file:./modules/<name>`) so `expoAutolinking.rnConfigCommand` / React Native Gradle Plugin picks up Codegen specs cleanly alongside Expo modules.
  5. Validate this hybrid bridge end-to-end with a single pilot module (`modules/network-intent`) in **Stage 1** before migrating the remaining 4 modules in Stages 3–4 and adding 3 new modules in Stages 2, 5, and 6.
- **Consequences:**
  - *Positive:* Standard React Native New Architecture JSI contracts, zero Expo lock-in for domain native modules, cleaner Kotlin JUnit testing without `expo-modules-core` test harnesses.
  - *Negative:* Higher boilerplate per module (Codegen specs, `BaseReactPackage`, `build.gradle`), incremental transition period where legacy Expo Modules coexist with migrated TurboModules until Stage 4 completes.
  - *Fallback:* If any specific RN `0.88.2` TurboModule `EventEmitter<T>` edge case breaks Codegen on Android, document it in a follow-up ADR and fall back to `RCTDeviceEventEmitter` for event payloads only.
