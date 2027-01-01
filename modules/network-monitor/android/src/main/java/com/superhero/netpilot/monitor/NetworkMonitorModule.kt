package com.superhero.netpilot.monitor

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import com.facebook.react.bridge.ReactApplicationContext
import org.json.JSONArray
import org.json.JSONObject

class NetworkMonitorModule(
    reactContext: ReactApplicationContext,
) : NativeNetworkMonitorSpec(reactContext) {
    private val appContext: Context = reactContext.applicationContext
    private val connectivityManager: ConnectivityManager? by lazy {
        appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
    }

    private val lock = Any()
    private var events: List<MonitorEventMath.MonitorEvent> = emptyList()
    private var callback: ConnectivityManager.NetworkCallback? = null

    @Volatile
    private var monitoring: Boolean = false

    override fun getName(): String = NAME

    private fun hasNetworkState(): Boolean =
        appContext.checkSelfPermission(Manifest.permission.ACCESS_NETWORK_STATE) == PackageManager.PERMISSION_GRANTED

    override fun startMonitoring(): Boolean {
        if (monitoring) return true
        val cm = connectivityManager ?: return false
        if (!hasNetworkState()) return false

        val cb =
            object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    val caps = cm.getNetworkCapabilities(network)
                    record("available", caps)
                }

                override fun onLost(network: Network) {
                    record("lost", null)
                }

                override fun onCapabilitiesChanged(
                    network: Network,
                    networkCapabilities: NetworkCapabilities,
                ) {
                    record("capabilities_changed", networkCapabilities)
                }
            }

        return try {
            cm.registerDefaultNetworkCallback(cb)
            callback = cb
            monitoring = true
            true
        } catch (_: SecurityException) {
            false
        } catch (_: Exception) {
            false
        }
    }

    override fun stopMonitoring() {
        val cm = connectivityManager
        val cb = callback
        callback = null
        monitoring = false
        if (cm != null && cb != null) {
            try {
                cm.unregisterNetworkCallback(cb)
            } catch (_: Exception) {
                // Already unregistered
            }
        }
    }

    override fun isMonitoring(): Boolean = monitoring

    override fun getEventsJson(): String {
        val snapshot = synchronized(lock) { events }
        val arr = JSONArray()
        for (ev in snapshot.asReversed()) {
            arr.put(
                JSONObject().apply {
                    put("timestampMs", ev.timestampMs)
                    put("kind", ev.kind)
                    put("transport", ev.transport)
                    put("validated", ev.validated)
                    put("metered", ev.metered)
                },
            )
        }
        return arr.toString()
    }

    override fun clearEvents() {
        synchronized(lock) {
            events = emptyList()
        }
    }

    override fun invalidate() {
        stopMonitoring()
        super.invalidate()
    }

    private fun record(
        kind: String,
        caps: NetworkCapabilities?,
    ) {
        val transport =
            if (caps == null) {
                "none"
            } else {
                MonitorEventMath.classifyTransition(
                    hasWifi = caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI),
                    hasCellular = caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR),
                    hasEthernet = caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET),
                    hasVpn = caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN),
                )
            }
        val validated = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) ?: false
        val metered = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)?.not() ?: false
        val ev =
            MonitorEventMath.MonitorEvent(
                timestampMs = System.currentTimeMillis(),
                kind = kind,
                transport = transport,
                validated = validated,
                metered = metered,
            )
        synchronized(lock) {
            events = MonitorEventMath.appendBounded(events, ev)
        }
    }

    companion object {
        const val NAME = "NetPilotNetworkMonitor"
    }
}
