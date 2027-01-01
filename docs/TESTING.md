# Testing & Quality Gates

NetPilot enforces automated static, unit, component, native JUnit, and Android Lint checks. **Android Lint must remain enabled** (never re-introduce `withAndroidDisableLint.js`).

## Quick Commands

| Command | Scope |
| --- | --- |
| `yarn verify` | Full JS/TS gate: `docs:sync` drift check, `tsc --noEmit`, `eslint src`, `ktlint`, `prettier --check`, `node --test`, Jest + RNTL |
| `yarn test` | `src/utils/__tests__/*.test.ts` (`node --test`) + Jest (`__tests__/*.test.{ts,tsx}`) |
| `yarn test:native` | Kotlin JUnit unit tests + Android Lint (`lintDebug`) across all 8 pure TurboModules |
| `yarn format` | Prettier + `ktlint -F` |

## Test Suites

- **`node --test` (13 suites, 26 tests):** `macVendors`, `motionMath`, `networkMath`.
- **Jest + RNTL v14 (6 suites, 23 tests):** `database`, `components`, `device`, `cellular`, `devTools`, `reportBuilder`.
- **Kotlin JUnit (8 modules):**
  - `modules/network-intent`: `IntentCatalogTest` (4/4)
  - `modules/device-diagnostics`: `DeviceMetricsMathTest` (3/3)
  - `modules/cellular-diagnostics`: `CellularMathTest` (6/6)
  - `modules/wifi-analyzer`: `WifiMathTest` (4/4)
  - `modules/lan-scanner`: `LanMathTest` (5/5)
  - `modules/network-speed`: `SpeedMathTest` (4/4)
  - `modules/sensor-lab`: `SensorMathTest` (4/4)
  - `modules/network-monitor`: `MonitorEventMathTest` (2/2)

## Maestro End-to-End Flows

12 E2E flows live under `maestro/` covering navigation, theme switching, Home, Network, Device, Sensors, Speed Test, Tools, Dev Toolbox, ADB Guide, History/Report Builder, and Settings/Privacy.

> **Environment note:** Maestro CLI and a physical Android device are not attached in this CI environment. Running the flows requires:
> ```bash
> maestro test maestro/
> ```

## Manual Hardware Checklist (Pending Device)

- [ ] Dual-SIM LTE/5G NR RSRP/RSRQ/SINR accuracy and SIM 2 freshness
- [ ] Wi-Fi 6/6E/7 `TransportInfo` link speeds, band width, and scan permissions
- [ ] LAN sweep ICMP vs TCP fallback separation on home subnet
- [ ] Speed test HTTPS caps, smooth 1 Gbps gauge animation, and zero button overlap
- [ ] Sensor Lab live ~10 Hz updates and clean unregister on tab switch
- [ ] Live `NetworkCallback` transitions (Wi-Fi ↔ Cellular ↔ Airplane ↔ VPN)
- [ ] Theme contrast and font scaling across Dark, AMOLED, and Light
