package com.superhero.netpilot.wifi

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.wifi.ScanResult
import android.net.wifi.WifiInfo
import android.net.wifi.WifiManager
import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import org.json.JSONArray
import org.json.JSONObject

class WifiAnalyzerModule(
    reactContext: ReactApplicationContext,
) : NativeWifiAnalyzerSpec(reactContext) {
    private val appContext: Context = reactContext.applicationContext
    private val wifiManager: WifiManager? by lazy {
        appContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
    }
    private val connectivityManager: ConnectivityManager? by lazy {
        appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
    }

    @Volatile
    private var lastScanRequestMs: Long = 0L

    override fun getName(): String = NAME

    private fun hasFineLocation(): Boolean =
        appContext.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun hasWifiState(): Boolean =
        appContext.checkSelfPermission(Manifest.permission.ACCESS_WIFI_STATE) == PackageManager.PERMISSION_GRANTED

    override fun startScan(): Boolean {
        val wm = wifiManager ?: return false
        if (!hasWifiState() || !hasFineLocation()) return false
        return try {
            @Suppress("DEPRECATION")
            val started = wm.startScan()
            if (started) {
                lastScanRequestMs = System.currentTimeMillis()
            }
            started
        } catch (_: SecurityException) {
            false
        } catch (_: Exception) {
            false
        }
    }

    override fun getLastScanTimestamp(): Double = lastScanRequestMs.toDouble()

    override fun getScanResultsJson(): String {
        val wm = wifiManager ?: return "[]"
        if (!hasWifiState() || !hasFineLocation()) return "[]"
        val out = JSONArray()
        try {
            val scans = wm.scanResults ?: return "[]"
            for (scan in scans) {
                val rawSsid =
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        scan.wifiSsid?.toString()
                    } else {
                        @Suppress("DEPRECATION")
                        scan.SSID
                    }
                val ssid = WifiMath.normalizeSsid(rawSsid) ?: ""
                val freq = scan.frequency
                val obj =
                    JSONObject().apply {
                        put("ssid", ssid)
                        put("bssid", scan.BSSID ?: "")
                        put("level", scan.level)
                        put("frequency", freq)
                        put("bandLabel", WifiMath.getBandLabel(freq))
                        put("capabilities", scan.capabilities ?: "")
                        put("channel", WifiMath.calculateChannel(freq))
                        put("channelWidthMhz", WifiMath.channelWidthCodeToMhz(scan.channelWidth))
                        put("wifiStandard", getWifiStandardString(scan))
                        put("timestampMs", System.currentTimeMillis())
                    }
                out.put(obj)
            }
        } catch (_: SecurityException) {
            return "[]"
        } catch (_: Exception) {
            return "[]"
        }
        return out.toString()
    }

    override fun getConnectedWifiInfoJson(): String {
        val obj =
            JSONObject().apply {
                put("ssid", JSONObject.NULL)
                put("bssid", JSONObject.NULL)
                put("level", JSONObject.NULL)
                put("frequency", JSONObject.NULL)
                put("linkSpeed", JSONObject.NULL)
                put("txLinkSpeedMbps", JSONObject.NULL)
                put("rxLinkSpeedMbps", JSONObject.NULL)
                put("bandLabel", JSONObject.NULL)
                put("wifiStandard", JSONObject.NULL)
                put("source", "Unavailable")
            }

        try {
            val infoPair = resolveWifiInfo()
            val info = infoPair.first
            if (info != null && info.networkId != -1) {
                val ssid = WifiMath.normalizeSsid(info.ssid)
                val freq = if (info.frequency > 0) info.frequency else null
                obj.put("ssid", ssid ?: JSONObject.NULL)
                obj.put("bssid", info.bssid ?: JSONObject.NULL)
                obj.put("level", if (info.rssi in -126..0) info.rssi else JSONObject.NULL)
                obj.put("frequency", freq ?: JSONObject.NULL)
                obj.put("bandLabel", if (freq != null) WifiMath.getBandLabel(freq) else JSONObject.NULL)
                obj.put("linkSpeed", if (info.linkSpeed > 0) info.linkSpeed else JSONObject.NULL)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    obj.put("txLinkSpeedMbps", if (info.txLinkSpeedMbps > 0) info.txLinkSpeedMbps else JSONObject.NULL)
                    obj.put("rxLinkSpeedMbps", if (info.rxLinkSpeedMbps > 0) info.rxLinkSpeedMbps else JSONObject.NULL)
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    obj.put("wifiStandard", wifiStandardCodeToLabel(info.wifiStandard, freq ?: 0))
                }
                obj.put("source", infoPair.second)
            }
        } catch (e: SecurityException) {
            obj.put("error", "permission_denied: ${e.message ?: "SecurityException"}")
        } catch (e: Exception) {
            obj.put("error", e.message ?: e.javaClass.simpleName)
        }
        return obj.toString()
    }

    private fun resolveWifiInfo(): Pair<WifiInfo?, String> {
        // API 31+ preferred path: TransportInfo from ConnectivityManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val cm = connectivityManager
            val network = cm?.activeNetwork
            val caps = if (network != null) cm.getNetworkCapabilities(network) else null
            if (caps != null && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                val transportInfo = caps.transportInfo
                if (transportInfo is WifiInfo) {
                    return transportInfo to "TransportInfo"
                }
            }
        }
        if (hasWifiState()) {
            @Suppress("DEPRECATION")
            val legacyInfo = wifiManager?.connectionInfo
            if (legacyInfo != null) {
                return legacyInfo to "WifiManager"
            }
        }
        return null to "Unavailable"
    }

    private fun wifiStandardCodeToLabel(
        standard: Int,
        frequencyMhz: Int,
    ): String {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return when (standard) {
                ScanResult.WIFI_STANDARD_11N -> "Wi-Fi 4 (11n)"
                ScanResult.WIFI_STANDARD_11AC -> "Wi-Fi 5 (11ac)"
                ScanResult.WIFI_STANDARD_11AX -> if (frequencyMhz >= 5925) "Wi-Fi 6E (11ax)" else "Wi-Fi 6 (11ax)"
                ScanResult.WIFI_STANDARD_11BE -> "Wi-Fi 7 (11be)"
                else -> "Legacy"
            }
        }
        return "Legacy"
    }

    private fun getWifiStandardString(scan: ScanResult): String =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            wifiStandardCodeToLabel(scan.wifiStandard, scan.frequency)
        } else {
            "Legacy"
        }

    companion object {
        const val NAME = "NetPilotWifiAnalyzer"
    }
}
