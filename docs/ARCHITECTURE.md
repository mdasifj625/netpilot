# NetPilot Architecture

NetPilot uses a layered, feature-oriented TypeScript frontend hosted in an **Expo SDK 58 prebuild shell** backed by **8 pure React Native Kotlin TurboModules (Codegen)**, **Zustand + MMKV** fast preferences, and **SQLite (`netpilot.db`) + Drizzle ORM** historical persistence. See [ADR-0001](ADR/0001-expo-shell-with-pure-turbomodules.md).

---

## High-Level Data Flow

```mermaid
flowchart TB
    subgraph UI["Presentation (src/app/ — thin routes)"]
        Home["1. Home"]
        Net["2. Network (Cellular / Wi-Fi / LAN / Speed)"]
        Dev["3. Device (Hardware / Battery / System / Sensors)"]
        Tools["4. Tools (Engineering / 20 Dev Tools / ADB / GPS)"]
        Hist["5. History (Events / Speed / Signal / Sessions / Reports / Trips)"]
        Settings["Settings · Privacy Centre · Manual · About"]
    end

    subgraph DS["Design System (src/design-system/)"]
        Tokens["Dark #0B0F14 · Light #F5F7FA · AMOLED #000000"]
        Comps["14 Named Reusable Components + Helpers"]
    end

    subgraph Domain["Feature Domain & ViewModels (src/features/*)"]
        VMs["Hooks / ViewModels / Zod Validators / Redactors"]
    end

    subgraph Infra["Infrastructure (src/infrastructure/)"]
        NativeWrap["native/ — DiscriminatedResult<T> (Zero Mocks)"]
        DB["database/ — netpilot.db + PRAGMA user_version Migrations"]
        Store["storage/ — Zustand + MMKV Preferences"]
        Mon["monitoring/ — Event Coordinator"]
    end

    subgraph Kotlin["Pure Kotlin TurboModules (modules/* — Codegen)"]
        M1["network-intent (Stage 1 spike)"]
        M2["device-diagnostics (Stage 2)"]
        M3["cellular-diagnostics (Stage 3)"]
        M4["wifi-analyzer (Stage 4)"]
        M5["lan-scanner (Stage 4)"]
        M6["network-speed (Stage 4)"]
        M7["sensor-lab (Stage 5)"]
        M8["network-monitor (Stage 6)"]
    end

    UI --> DS
    UI --> VMs
    VMs --> NativeWrap
    VMs --> DB
    VMs --> Store
    VMs --> Mon
    NativeWrap --> Kotlin
    Mon --> M8
    Mon --> DB
```

---

## Layer Boundaries

- **`src/app/`**: Thin Expo Router route files only — wire navigation headers and render feature screens. Zero native API calls, SQL queries, or heavy math.
- **`src/design-system/`**: Theme tokens (`dark`, `light`, `amoled`, `system`), `ThemeProvider`, typography definitions (`IBM Plex Sans` + `JetBrains Mono`), and all 14 required reusable components. Zero feature imports.
- **`src/features/<feature>/`**: Domain models, pure helpers, Zod parsers, ViewModel hooks, and modular screen sub-components.
- **`src/infrastructure/native/`**: Typed wrappers returning `NativeResult<T>` discriminated unions (`ok` / `unavailable` / `permission_denied` / `error`). Never return mock values.
- **`src/infrastructure/database/`**: Single `netpilot.db` instance, ordered `PRAGMA user_version` migrations, repositories, pagination, batch writes, 30-day default retention service, JSON backup/restore validator, and `PRAGMA integrity_check`.
- **`src/infrastructure/storage/`**: MMKV-backed Zustand preferences (`themeMode`, `retentionDays`, `pollingIntervalMs`, `homeCardOrder`, `reportRedactionDefaults`, etc.).
- **`src/shared/`**: Pure math, formatting, unit conversions, error sanitization, and URL validators.
- **`modules/*`**: Pure React Native TurboModules authored with `Native*Spec.ts` (Codegen) + Kotlin `BaseReactPackage` / `TurboModule`. Legacy NetPilot Expo Modules (`cellular-diagnostics`, `wifi-analyzer`, `lan-scanner`, `network-speed`) are migrated in Stages 3–4 as tracked in [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Migration Transition Status (Stage 1)

| Module | Stage 1 Bridge | Target Stage |
| :--- | :--- | :--- |
| `modules/network-intent` | **Pure RN TurboModule (Codegen spike)** | Stage 1 (pilot), Stage 3 UI |
| `modules/device-diagnostics` | Pending | Stage 2 |
| `modules/cellular-diagnostics` | Legacy Expo Module (zero-mock wrapper) | Stage 3 TurboModule rewrite |
| `modules/wifi-analyzer` | Legacy Expo Module (zero-mock wrapper) | Stage 4 TurboModule rewrite |
| `modules/lan-scanner` | Legacy Expo Module (zero-mock wrapper) | Stage 4 TurboModule rewrite |
| `modules/network-speed` | Legacy Expo Module (zero-mock wrapper) | Stage 4 TurboModule rewrite |
| `modules/sensor-lab` | Pending | Stage 5 |
| `modules/network-monitor` | Pending | Stage 6 |
