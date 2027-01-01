# NetPilot Performance & Resource Budget

NetPilot is designed to run on mid-range and flagship Android devices (`minSdk 26`) without blocking the UI thread, leaking listeners, or exhausting battery/data quotas.

## Threading Model

| Subsystem | Execution Context | Throttling / Caps |
| --- | --- | --- |
| `NetPilotCellularDiagnostics` | Single-thread executor (`TelephonyCallback` / `PhoneStateListener`) | Unregistered on `stopSignalListener()` / `invalidate()` |
| `NetPilotWifiAnalyzer` | Background coroutine/executor | Uses API 31+ `ConnectivityManager` `TransportInfo` |
| `NetPilotLanScanner` | Bounded thread pool | Strict IPv4 validation; streams events via `DeviceEventManagerModule` |
| `NetPilotNetworkSpeed` | OkHttp background dispatcher | **8 s** max per phase · **250 MB** max per phase · **32 KB / 16 KB** buffers · HTTPS only |
| `NetPilotSensorLab` | Dedicated `HandlerThread` | Throttled to **~10 Hz**; unregistered on `stopListening()` / `invalidate()` |
| `NetPilotNetworkMonitor` | `ConnectivityManager.NetworkCallback` | Bounded ring buffer (`MonitorEventMath.appendBounded`); unregistered on `stopMonitoring()` / `invalidate()` |
| `netpilot.db` (SQLite) | Async `expo-sqlite` calls | `WAL` mode, prepared statements, transactions, pagination |
| `SignalGauge` needle | `requestAnimationFrame` exponential damping | Stops immediately when `|target - current| < 0.001` (0% idle CPU) |

## Memory & Storage Limits

- **Report export & backup restore:** Zod-validated restore payload capped at **10 MB** (`src/infrastructure/database/restoreValidator.ts`).
- **ADB `dumpsys` importer:** Capped at **100 KB** (`src/app/adb-guide.tsx`).
- **Retention policy:** Default **30 days** (`7 / 30 / 90 / 180 / Indefinite`). Auto-cleanup never deletes user-created `diagnostic_reports` or `app_settings`.
- **No continuous background polling:** Stage 6 monitoring is strictly event-driven (`NetworkCallback`).

## Known Build / Runtime Notes

- On clean `yarn prebuild`, React Native `0.88` has a CMake ordering race requiring `:react-native-worklets:generateCodegenArtifactsFromSchema` before `:app:assembleDebug`.
- Physical device profiling (frame pacing, cold start latency, peak RSS, battery drain) is **pending** hardware attachment.
