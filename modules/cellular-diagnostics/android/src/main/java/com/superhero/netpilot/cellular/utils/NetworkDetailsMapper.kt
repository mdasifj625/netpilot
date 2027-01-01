package com.superhero.netpilot.cellular.utils

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.TrafficStats
import android.os.Build
import org.json.JSONObject

object NetworkDetailsMapper {
    fun getNetworkDetailsJson(context: Context): String {
        val obj = JSONObject()
        val hasNetworkState =
            context.checkSelfPermission(Manifest.permission.ACCESS_NETWORK_STATE) == PackageManager.PERMISSION_GRANTED
        val totalRx = TrafficStats.getTotalRxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }
        val totalTx = TrafficStats.getTotalTxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }
        val mobileRx = TrafficStats.getMobileRxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }
        val mobileTx = TrafficStats.getMobileTxBytes().let { if (it == TrafficStats.UNSUPPORTED.toLong()) null else it }

        obj.put("ipAddress", JSONObject.NULL)
        obj.put("gateway", JSONObject.NULL)
        obj.put("dns", JSONObject.NULL)
        obj.put("vpnActive", false)
        obj.put("subnetPrefix", JSONObject.NULL)
        obj.put("ipv6Address", JSONObject.NULL)
        obj.put("interfaceName", JSONObject.NULL)
        obj.put("activeTransport", "none")
        obj.put("isMetered", false)
        obj.put("supportedAbi", Build.SUPPORTED_ABIS.firstOrNull() ?: "Unknown")
        obj.put("rxBytes", totalRx?.toDouble() ?: JSONObject.NULL)
        obj.put("txBytes", totalTx?.toDouble() ?: JSONObject.NULL)
        obj.put("mobileRxBytes", mobileRx?.toDouble() ?: JSONObject.NULL)
        obj.put("mobileTxBytes", mobileTx?.toDouble() ?: JSONObject.NULL)

        try {
            if (!hasNetworkState) {
                obj.put("error", "permission_denied: ACCESS_NETWORK_STATE")
                return obj.toString()
            }
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val activeNetwork = cm.activeNetwork
            if (activeNetwork != null) {
                val caps = cm.getNetworkCapabilities(activeNetwork)
                val isVpn = caps?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) ?: false
                obj.put("vpnActive", isVpn)
                obj.put("isMetered", caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)?.not() ?: false)

                val transport =
                    when {
                        caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true -> "wifi"
                        caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true -> "cellular"
                        caps?.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) == true -> "ethernet"
                        isVpn -> "vpn"
                        else -> "other"
                    }
                obj.put("activeTransport", transport)

                val linkProperties = cm.getLinkProperties(activeNetwork)
                if (linkProperties != null) {
                    val ipv4 =
                        linkProperties.linkAddresses.firstOrNull {
                            val host = it.address.hostAddress
                            host != null && !host.contains(":")
                        }
                    obj.put("ipAddress", ipv4?.address?.hostAddress ?: JSONObject.NULL)
                    obj.put("subnetPrefix", ipv4?.prefixLength ?: JSONObject.NULL)

                    val ipv6 =
                        linkProperties.linkAddresses.firstOrNull {
                            val host = it.address.hostAddress
                            host != null && host.contains(":")
                        }
                    val ipv6Clean =
                        ipv6
                            ?.address
                            ?.hostAddress
                            ?.split("%")
                            ?.firstOrNull()
                    obj.put("ipv6Address", ipv6Clean ?: JSONObject.NULL)
                    obj.put("interfaceName", linkProperties.interfaceName ?: JSONObject.NULL)

                    val dnsList = linkProperties.dnsServers.mapNotNull { it.hostAddress }
                    obj.put("dns", if (dnsList.isNotEmpty()) dnsList.joinToString(", ") else JSONObject.NULL)

                    val gateway =
                        linkProperties.routes
                            .firstOrNull { it.isDefaultRoute && it.gateway != null }
                            ?.gateway
                            ?.hostAddress
                    obj.put("gateway", gateway ?: JSONObject.NULL)
                }
            }
        } catch (e: SecurityException) {
            obj.put("error", "permission_denied: ${e.message ?: "SecurityException"}")
        } catch (e: Exception) {
            obj.put("error", e.message ?: e.javaClass.simpleName)
        }
        return obj.toString()
    }
}
