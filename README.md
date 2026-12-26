# NetPilot

NetPilot is an Android network diagnostics and GPS mobility app built with **React Native Expo (SDK 58 / Android API 37)** and **custom native Kotlin modules** — featuring a streamlined 4-tab UI (**Dashboard**, **WiFi**, **Net Speed**, **Motion**) plus modal **Tools**, **Settings**, **About**, and **offline User Manual** screens with zero ads or analytics.

---

## Quick Start

```bash
yarn install
yarn prebuild:clean
yarn android
```

*(For x86_64 emulators, run `yarn android:emu` instead of `yarn android`.)*

---

## Documentation (`docs/`)

All project documentation is organized in [`docs/`](docs/):

| Document | Contents |
| --- | --- |
| **[USER_MANUAL.md](docs/USER_MANUAL.md)** | Complete guide to every screen, metric, flow, setting, privacy detail & FAQ *(also rendered natively inside the app)* |
| **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** | MVVM architecture, Mermaid data-flow diagram, folder map, MMKV/SQLite persistence & all 5 native Kotlin module APIs |
| **[DEVELOPMENT.md](docs/DEVELOPMENT.md)** | Prerequisites, setup, Yarn scripts, unit tests, linting, `adb logcat` debugging, CI/CD & release signing |
| **[CONTRIBUTING.md](docs/CONTRIBUTING.md)** | PR workflow, coding standards & MVVM contribution guidelines |
| **[SECURITY.md](docs/SECURITY.md)** | Supported versions & vulnerability disclosure policy |
| **[CODE_OF_CONDUCT.md](docs/CODE_OF_CONDUCT.md)** | Community standards (Contributor Covenant 2.1) |
