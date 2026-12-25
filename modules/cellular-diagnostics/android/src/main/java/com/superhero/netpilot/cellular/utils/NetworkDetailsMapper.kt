package com.superhero.netpilot.cellular.utils

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.TrafficStats
import android.os.Build

object NetworkDetailsMapper {
    fun getNetworkDetailsMap(context: Context): Map<String, Any?> {
        val totalRx = TrafficStats.getTotalRxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }
        val totalTx = TrafficStats.getTotalTxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }
        val mobileRx = TrafficStats.getMobileRxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }
        val mobileTx = TrafficStats.getMobileTxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }

        val result =
            mutableMapOf<String, Any?>(
                "ipAddress" to null,
                "gateway" to null,
                "dns" to null,
                "vpnActive" to false,
                "subnetPrefix" to null,
                "ipv6Address" to null,
                "interfaceName" to null,
                "activeTransport" to "none",
                "isMetered" to false,
                "supportedAbi" to (Build.SUPPORTED_ABIS.firstOrNull() ?: "Unknown"),
                "rxBytes" to totalRx?.toDouble(),
                "txBytes" to totalTx?.toDouble(),
                "mobileRxBytes" to mobileRx?.toDouble(),
                "mobileTxBytes" to mobileTx?.toDouble(),
            )
        try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val activeNetwork = cm.activeNetwork
            if (activeNetwork != null) {
                val caps = cm.getNetworkCapabilities(activeNetwork)
                val isVpn = caps?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) ?: false
                result["vpnActive"] = isVpn
                result["isMetered"] = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)?.not() ?: false

                result["activeTransport"] =
                    when {
                        caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true -> "wifi"
                        caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true -> "cellular"
                        caps?.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) == true -> "ethernet"
                        isVpn -> "vpn"
                        else -> "other"
                    }

                val linkProperties = cm.getLinkProperties(activeNetwork)
                if (linkProperties != null) {
                    val ipv4 =
                        linkProperties.linkAddresses.firstOrNull {
                            it.address.hostAddress != null &&
                                !it.address.hostAddress!!.contains(":")
                        }
                    result["ipAddress"] = ipv4?.address?.hostAddress
                    result["subnetPrefix"] = ipv4?.prefixLength

                    val ipv6 =
                        linkProperties.linkAddresses.firstOrNull {
                            it.address.hostAddress != null &&
                                it.address.hostAddress!!.contains(":")
                        }
                    result["ipv6Address"] =
                        ipv6
                            ?.address
                            ?.hostAddress
                            ?.split("%")
                            ?.get(0)

                    result["interfaceName"] = linkProperties.interfaceName

                    val dnsList =
                        linkProperties.dnsServers
                            .mapNotNull { it.hostAddress }
                    result["dns"] = if (dnsList.isNotEmpty()) dnsList.joinToString(", ") else null

                    val gateway =
                        linkProperties.routes
                            .firstOrNull { it.isDefaultRoute && it.gateway != null }
                            ?.gateway
                            ?.hostAddress
                    result["gateway"] = gateway
                }
            }
        } catch (_: Exception) {
            // Preserve defaults
        }
        return result
    }
}
