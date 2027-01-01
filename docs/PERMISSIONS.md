# Permissions & Platform Boundaries

NetPilot requests only the minimum runtime permissions needed for user-initiated diagnostics. Every protected API call is guarded with `checkSelfPermission` and catches `SecurityException` / `UnsupportedOperationException` with typed `Unavailable` results.

## Runtime Permissions

| Permission | Used By | Purpose | Behavior If Denied |
| --- | --- | --- | --- |
| `ACCESS_FINE_LOCATION` | Cellular, Wi-Fi, GPS Speedometer | Read cell tower info, connected SSID/BSSID, Wi-Fi scan results, GPS fixes | Shows `PermissionCard` with explanation; restricted fields return `Unavailable` |
| `ACCESS_COARSE_LOCATION` | Cellular, Wi-Fi | Approximate location fallback | Same as above (fine location preferred on API 29+) |
| `READ_PHONE_STATE` | Cellular | Subscription metadata, network type, dual-SIM state | SIM metadata marked `Unavailable` |
| `ACCESS_NETWORK_STATE` / `ACCESS_WIFI_STATE` | Network, Monitor | Normal install-time permissions for transport/link inspection | Granted automatically |
| `INTERNET` | Speed test, LAN, DNS, optional public IP lookup | User-initiated HTTPS speed/latency tests and LAN probes | Fails gracefully with typed error |

## What NetPilot Never Requests or Does

- **No `ROOT` / `su` execution.** Only checks read-only binary paths for informational display.
- **No arbitrary shell execution.** ADB Guide only provides copyable read-only `dumpsys` commands and a Zod-validated importer.
- **No `READ_CONTACTS`, `READ_SMS`, `CAMERA`, `RECORD_AUDIO`, or ad IDs.** Camera specs use `CameraManager.getCameraCharacteristics()` which requires no `CAMERA` permission.
- **No silent modem locking.** NetPilot cannot force LTE/5G bands; it only offers validated `android.settings.*` intents and best-effort dialer prefill.
