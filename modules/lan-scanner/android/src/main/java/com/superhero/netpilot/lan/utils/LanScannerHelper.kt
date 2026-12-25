package com.superhero.netpilot.lan.utils

import android.content.Context
import android.net.ConnectivityManager
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.TimeUnit

object LanScannerHelper {
    private val IPV4_REGEX = Regex("^((25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1?\\d?\\d)$")
    private val HOST_REGEX = Regex("^[a-zA-Z0-9._:-]{1,253}$")
    private val TIME_REGEX = Regex("time[=<]([0-9]+(?:\\.[0-9]+)?)\\s*ms", RegexOption.IGNORE_CASE)
    private val IP_IN_LINE_REGEX = Regex("(\\d{1,3}(?:\\.\\d{1,3}){3})")

    private const val MAX_SCAN_HOSTS = 1022

    data class SubnetRange(
        val cidr: String,
        val hosts: List<String>,
    )

    data class PingResult(
        val reachable: Boolean,
        val rttMs: Double,
    )

    fun isValidIpv4(ip: String): Boolean = IPV4_REGEX.matches(ip)

    fun isValidHost(host: String): Boolean = HOST_REGEX.matches(host)

    fun getLocalSubnetRange(context: Context): SubnetRange? {
        try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val activeNetwork = cm.activeNetwork ?: return null
            val linkProperties = cm.getLinkProperties(activeNetwork) ?: return null
            val linkAddr =
                linkProperties.linkAddresses.firstOrNull {
                    val host = it.address.hostAddress
                    host != null && !host.contains(":")
                } ?: return null

            val ipv4 = linkAddr.address.hostAddress ?: return null
            val prefix = linkAddr.prefixLength.coerceIn(16, 30)
            val ipInt = ipv4ToInt(ipv4) ?: return null

            // Cap host range to avoid scanning 65k hosts on /16 networks
            val effectivePrefix = if (prefix < 22) 22 else prefix
            val mask = if (effectivePrefix == 0) 0 else (-1 shl (32 - effectivePrefix))
            val network = ipInt and mask
            val broadcast = network or mask.inv()
            val totalUsable = (broadcast.toLong() - network.toLong() - 1L).coerceAtMost(MAX_SCAN_HOSTS.toLong()).toInt()

            val hosts = ArrayList<String>(totalUsable.coerceAtLeast(0))
            for (offset in 1..totalUsable) {
                val hostIp = intToIpv4(network + offset)
                if (hostIp != ipv4) {
                    hosts.add(hostIp)
                }
            }
            return SubnetRange(cidr = "${intToIpv4(network)}/$prefix", hosts = hosts)
        } catch (_: Exception) {
            return null
        }
    }

    private fun ipv4ToInt(ip: String): Int? {
        val parts = ip.split(".")
        if (parts.size != 4) return null
        return try {
            var acc = 0
            for (part in parts) {
                val octet = part.toInt()
                if (octet !in 0..255) return null
                acc = (acc shl 8) or octet
            }
            acc
        } catch (_: Exception) {
            null
        }
    }

    private fun intToIpv4(value: Int): String =
        "${(value ushr 24) and 255}.${(value ushr 16) and 255}.${(value ushr 8) and 255}.${value and 255}"

    fun pingOnce(
        host: String,
        timeoutSeconds: Int = 1,
    ): PingResult {
        val cleanHost = host.trim()
        if (!isValidHost(cleanHost)) return PingResult(false, -1.0)
        return try {
            val startNs = System.nanoTime()
            val process =
                ProcessBuilder("ping", "-c", "1", "-W", timeoutSeconds.toString(), cleanHost)
                    .redirectErrorStream(true)
                    .start()
            val output = process.inputStream.bufferedReader().use { it.readText() }
            val finished = process.waitFor(timeoutSeconds + 2L, TimeUnit.SECONDS)
            if (!finished) {
                process.destroyForcibly()
                return PingResult(false, -1.0)
            }
            val exitCode = process.exitValue()
            val fallbackMs = (System.nanoTime() - startNs) / 1_000_000.0
            if (exitCode == 0) {
                val parsed =
                    TIME_REGEX
                        .find(output)
                        ?.groupValues
                        ?.get(1)
                        ?.toDoubleOrNull()
                PingResult(true, parsed ?: fallbackMs)
            } else {
                PingResult(false, -1.0)
            }
        } catch (_: Exception) {
            PingResult(false, -1.0)
        }
    }

    fun tcpPing(
        host: String,
        port: Int = 443,
        timeoutMs: Int = 1500,
    ): PingResult {
        val cleanHost = host.trim()
        if (!isValidHost(cleanHost)) return PingResult(false, -1.0)
        return try {
            val startNs = System.nanoTime()
            Socket().use { socket ->
                socket.connect(InetSocketAddress(cleanHost, port), timeoutMs)
            }
            val rttMs = (System.nanoTime() - startNs) / 1_000_000.0
            PingResult(true, rttMs)
        } catch (_: Exception) {
            PingResult(false, -1.0)
        }
    }

    fun getHostName(ip: String): String? =
        try {
            val addr = InetAddress.getByName(ip)
            val host = addr.canonicalHostName
            if (host == ip) null else host
        } catch (_: Exception) {
            null
        }

    fun queryDnsLatencyMs(
        dnsServer: String,
        domain: String,
        timeoutMs: Int = 2000,
    ): Double {
        if (!isValidIpv4(dnsServer) || !isValidHost(domain)) return -1.0
        return try {
            val packetBytes = buildDnsQuery(domain)
            DatagramSocket().use { socket ->
                socket.soTimeout = timeoutMs
                val address = InetAddress.getByName(dnsServer)
                val sendPacket = DatagramPacket(packetBytes, packetBytes.size, address, 53)
                val recvBuf = ByteArray(512)
                val recvPacket = DatagramPacket(recvBuf, recvBuf.size)
                val startNs = System.nanoTime()
                socket.send(sendPacket)
                socket.receive(recvPacket)
                (System.nanoTime() - startNs) / 1_000_000.0
            }
        } catch (_: Exception) {
            -1.0
        }
    }

    private fun buildDnsQuery(domain: String): ByteArray {
        val out = mutableListOf<Byte>()
        // Transaction ID (random)
        val txId = (System.nanoTime() and 0xFFFF).toInt()
        out.add(((txId ushr 8) and 0xFF).toByte())
        out.add((txId and 0xFF).toByte())
        // Flags: standard recursive query (0x0100)
        out.add(0x01)
        out.add(0x00)
        // QDCOUNT = 1, ANCOUNT = 0, NSCOUNT = 0, ARCOUNT = 0
        out.addAll(listOf(0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00))
        for (label in domain.trimEnd('.').split('.')) {
            val bytes = label.toByteArray(Charsets.US_ASCII)
            out.add(bytes.size.toByte())
            out.addAll(bytes.toList())
        }
        out.add(0x00) // End of QNAME
        out.addAll(listOf(0x00, 0x01)) // QTYPE = A
        out.addAll(listOf(0x00, 0x01)) // QCLASS = IN
        return out.toByteArray()
    }

    fun traceHop(
        host: String,
        ttl: Int,
        timeoutSeconds: Int = 1,
    ): Map<String, Any?> {
        val cleanHost = host.trim()
        if (!isValidHost(cleanHost)) {
            return mapOf("ttl" to ttl, "ip" to null, "hostname" to null, "rttMs" to -1.0, "reached" to false)
        }
        return try {
            val startNs = System.nanoTime()
            val process =
                ProcessBuilder("ping", "-c", "1", "-t", ttl.toString(), "-W", timeoutSeconds.toString(), cleanHost)
                    .redirectErrorStream(true)
                    .start()
            val output = process.inputStream.bufferedReader().use { it.readText() }
            val finished = process.waitFor(timeoutSeconds + 2L, TimeUnit.SECONDS)
            if (!finished) {
                process.destroyForcibly()
                return mapOf("ttl" to ttl, "ip" to null, "hostname" to null, "rttMs" to -1.0, "reached" to false)
            }
            val exitCode = process.exitValue()
            val fallbackMs = (System.nanoTime() - startNs) / 1_000_000.0
            val lines = output.lines()
            val fromLine =
                lines.firstOrNull {
                    it.contains("From ", ignoreCase = true) ||
                        it.contains("bytes from ", ignoreCase = true)
                }
            val ip = fromLine?.let { IP_IN_LINE_REGEX.find(it)?.groupValues?.get(1) }
            val rtt =
                TIME_REGEX
                    .find(output)
                    ?.groupValues
                    ?.get(1)
                    ?.toDoubleOrNull() ?: if (ip != null) fallbackMs else -1.0
            val reached = exitCode == 0
            mapOf(
                "ttl" to ttl,
                "ip" to ip,
                "hostname" to ip?.let { getHostName(it) },
                "rttMs" to rtt,
                "reached" to reached,
            )
        } catch (_: Exception) {
            mapOf("ttl" to ttl, "ip" to null, "hostname" to null, "rttMs" to -1.0, "reached" to false)
        }
    }

    fun sendWakeOnLan(macAddress: String): Boolean {
        return try {
            val clean = macAddress.replace(Regex("[^a-fA-F0-9]"), "")
            if (clean.length != 12) return false
            val macBytes = ByteArray(6) { i -> clean.substring(i * 2, i * 2 + 2).toInt(16).toByte() }
            val payload = ByteArray(6 + 16 * macBytes.size)
            for (i in 0..5) payload[i] = 0xFF.toByte()
            for (i in 6 until payload.size step 6) {
                System.arraycopy(macBytes, 0, payload, i, 6)
            }
            DatagramSocket().use { socket ->
                socket.broadcast = true
                val packet = DatagramPacket(payload, payload.size, InetAddress.getByName("255.255.255.255"), 9)
                socket.send(packet)
            }
            true
        } catch (_: Exception) {
            false
        }
    }
}
