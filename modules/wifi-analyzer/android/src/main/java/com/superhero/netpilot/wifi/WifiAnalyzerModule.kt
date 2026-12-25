package com.superhero.netpilot.wifi

import android.content.Context
import android.net.wifi.ScanResult
import android.net.wifi.WifiManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WifiAnalyzerModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val wifiManager: WifiManager
        get() = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager

    @Volatile
    private var lastScanRequestMs: Long = 0L

    override fun definition() =
        ModuleDefinition {
            Name("WifiAnalyzer")

            Function("startScan") {
                return@Function try {
                    @Suppress("DEPRECATION")
                    val started = wifiManager.startScan()
                    if (started) {
                        lastScanRequestMs = System.currentTimeMillis()
                    }
                    started
                } catch (_: Exception) {
                    false
                }
            }

            Function("getLastScanTimestamp") {
                return@Function lastScanRequestMs.toDouble()
            }

            Function("getScanResults") {
                return@Function getScanResultsList()
            }

            Function("getConnectedWifiInfo") {
                return@Function getConnectedWifiInfoMap()
            }
        }

    private fun getScanResultsList(): List<Map<String, Any?>> {
        val resultList = mutableListOf<Map<String, Any?>>()
        try {
            val scans = wifiManager.scanResults
            if (scans != null) {
                for (scan in scans) {
                    val ssid =
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            scan.wifiSsid?.toString()?.removeSurrounding("\"") ?: ""
                        } else {
                            @Suppress("DEPRECATION")
                            scan.SSID ?: ""
                        }
                    resultList.add(
                        mapOf(
                            "ssid" to ssid,
                            "bssid" to scan.BSSID,
                            "level" to scan.level,
                            "frequency" to scan.frequency,
                            "capabilities" to (scan.capabilities ?: ""),
                            "channel" to calculateChannel(scan.frequency),
                            "channelWidthMhz" to getChannelWidthMhz(scan),
                            "wifiStandard" to getWifiStandardString(scan),
                        ),
                    )
                }
            }
        } catch (_: SecurityException) {
            // Location permissions not granted
        } catch (_: Exception) {
            // General error
        }
        return resultList
    }

    private fun getConnectedWifiInfoMap(): Map<String, Any?> {
        val result =
            mutableMapOf<String, Any?>(
                "ssid" to null,
                "bssid" to null,
                "level" to null,
                "frequency" to null,
                "linkSpeed" to null,
            )
        try {
            @Suppress("DEPRECATION")
            val info = wifiManager.connectionInfo
            if (info != null && info.networkId != -1) {
                var ssid = info.ssid
                if (ssid != null && ssid.startsWith("\"") && ssid.endsWith("\"")) {
                    ssid = ssid.substring(1, ssid.length - 1)
                }
                result["ssid"] = if (ssid == "<unknown ssid>") null else ssid
                result["bssid"] = info.bssid
                result["level"] = info.rssi
                result["frequency"] = info.frequency
                result["linkSpeed"] = info.linkSpeed
            }
        } catch (_: Exception) {
            // Ignore
        }
        return result
    }

    private fun calculateChannel(frequency: Int): Int =
        when {
            frequency == 2484 -> 14
            frequency in 2412..2472 -> (frequency - 2407) / 5
            frequency in 5180..5885 -> (frequency - 5000) / 5
            frequency in 5955..7115 -> (frequency - 5950) / 5
            else -> 0
        }

    private fun getChannelWidthMhz(scan: ScanResult): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            when (scan.channelWidth) {
                ScanResult.CHANNEL_WIDTH_20MHZ -> 20
                ScanResult.CHANNEL_WIDTH_40MHZ -> 40
                ScanResult.CHANNEL_WIDTH_80MHZ -> 80
                ScanResult.CHANNEL_WIDTH_160MHZ,
                ScanResult.CHANNEL_WIDTH_80MHZ_PLUS_MHZ,
                -> 160
                else -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && scan.channelWidth == 5) 320 else 20
            }
        } else {
            20
        }

    private fun getWifiStandardString(scan: ScanResult): String {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return when (scan.wifiStandard) {
                ScanResult.WIFI_STANDARD_11N -> "Wi-Fi 4 (11n)"
                ScanResult.WIFI_STANDARD_11AC -> "Wi-Fi 5 (11ac)"
                ScanResult.WIFI_STANDARD_11AX -> if (scan.frequency >= 5925) "Wi-Fi 6E (11ax)" else "Wi-Fi 6 (11ax)"
                ScanResult.WIFI_STANDARD_11BE -> "Wi-Fi 7 (11be)"
                else -> "Legacy"
            }
        }
        return "Legacy"
    }
}
