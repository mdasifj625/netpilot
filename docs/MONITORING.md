# Network Monitoring Architecture

Stage 6 introduced `modules/network-monitor` (`@netpilot/network-monitor`, TurboModule `NetPilotNetworkMonitor`) as a lightweight, event-driven connectivity monitor.

## How It Works

1. **`NetworkMonitorModule.kt`** registers a `ConnectivityManager.NetworkCallback` using `registerDefaultNetworkCallback()` (API 24+, compatible with `minSdk 26`).
2. Each `onAvailable`, `onLost`, `onCapabilitiesChanged`, and `onBlockedStatusChanged` callback is classified by pure JVM-tested `MonitorEventMath.classifyTransition()` into normalized states:
   - `wifi`, `cellular`, `ethernet`, `vpn`, `other`, `none` (including VPN combinations such as `wifi+vpn`, `cellular+vpn`).
3. Events are stored in a bounded ring buffer (`MonitorEventMath.appendBounded()`) and emitted to JS via `DeviceEventManagerModule` (`onNetworkTransition`).
4. **`monitoringCoordinator.ts`** subscribes safely from JS and exposes `startMonitoring()`, `stopMonitoring()`, and event unsubscribe helpers.
5. On `stopMonitoring()` or module `invalidate()`, the callback is cleanly unregistered to prevent leaks.

## Scope & Honest Limitations

- Current monitoring is **foreground event-driven** while the app process is alive.
- Persistent background monitoring (`WorkManager` periodic checks and opt-in foreground service notification) is **not yet enabled** in v2.0.0 and should remain user opt-in if added in a later release.
- Network transitions never log sensitive identifiers (SSID, BSSID, public IP, cell CGI, GPS) in exported reports when redaction is enabled (default ON).
