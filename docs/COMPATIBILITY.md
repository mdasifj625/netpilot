# Android Compatibility Matrix

NetPilot targets **Android 8.0+ (`minSdkVersion 26`)** through **Android 17 (`compileSdkVersion 37` / `targetSdkVersion 37`)**.

## API Level Behavior

| Feature / API | API 26–28 | API 29–30 | API 31–33 | API 34–37 |
| --- | --- | --- | --- | --- |
| **Cellular signal listener** | `PhoneStateListener` fallback | `PhoneStateListener` fallback | `TelephonyCallback` | `TelephonyCallback` |
| **5G NR (`CellInfoNr`)** | Unavailable | Supported where hardware exposes | Supported | Supported |
| **MCC/MNC strings (`mccString`)** | Legacy int fallback | String API | String API | String API |
| **Wi-Fi connected `WifiInfo`** | `WifiManager.connectionInfo` | `WifiManager.connectionInfo` | `ConnectivityManager` `TransportInfo` | `ConnectivityManager` `TransportInfo` |
| **SoC model / manufacturer** | `Unavailable` | `Unavailable` | `Build.SOC_MODEL` / `SOC_MANUFACTURER` | `Build.SOC_MODEL` / `SOC_MANUFACTURER` |
| **Thermal status** | `Unavailable` | `PowerManager.currentThermalStatus` | `PowerManager.currentThermalStatus` | `PowerManager.currentThermalStatus` |
| **Battery cycle count** | `Unavailable` | `Unavailable` | `Unavailable` | `EXTRA_CYCLE_COUNT` (if OEM reports) |
| **Intent visibility (`<queries>`)** | Unrestricted | Unrestricted | Restricted to `<queries>` | Restricted to `<queries>` |

## OEM & SELinux Caveats

- **CPU frequencies & real-time CPU%:** SELinux restricts `/proc/stat` and some `/sys/devices/system/cpu/` nodes on modern Android. NetPilot returns `null` / `Unavailable` instead of fabricating CPU%.
- **Diagnostic dial codes (`*#*#4636#*#*`, `*#0*#`, etc.):** Most OEMs restrict direct `SECRET_CODE` broadcast launches. `launchDiagnosticCode()` falls back honestly to `ACTION_DIAL` prefill.
- **Standby SIM 2 freshness:** Some dual-SIM modems throttle `requestCellInfoUpdate` for the non-data subscription; NetPilot tracks `cellTimestampMs` and flags stale readings explicitly.
- **Sensor availability:** Featured 11 sensors depend on device hardware; missing sensors are shown as unavailable rather than hidden silently.
