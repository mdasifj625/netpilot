# ADR-0004: Zero Mock or Fabricated Data in Production & Web Builds

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** NetPilot `v1.5.0` native wrappers (`modules/cellular-diagnostics/index.ts`, `modules/wifi-analyzer/index.ts`, `modules/lan-scanner/index.ts`) and `src/database/speedHistoryRepo.ts` returned hardcoded mock carriers, fake Wi-Fi APs, fake ping RTTs, and seeded speed-test rows when native modules were missing (e.g., on web). `docs/upgrade.md` Sections 1 and 26 strictly forbid fake values, simulated network status, or fabricated hardware specs in production.
- **Decision:**
  1. Remove all hardcoded mock fallbacks from production native wrappers, repositories, and screens.
  2. Return typed discriminated states (`{ status: "ok", data, source, timestamp } | { status: "unavailable", reason, message }`) across native bridge boundaries.
  3. Keep the `yarn web` preview build functional strictly as a UI/shell preview displaying honest `"Native Android API unavailable on web"` states.
  4. Isolate mock data strictly inside unit/UI/emulator test directories (`__tests__/`, `__mocks__/`, Kotlin `src/test/`).
- **Consequences:**
  - *Positive:* Impossible for fabricated telemetry to leak into screenshots, bug reports, exports, or release APKs.
  - *Negative:* Web preview no longer displays populated telemetry cards — users inspect real measurements on Android devices/emulators (and never treat emulator modem values as real RF validation).
