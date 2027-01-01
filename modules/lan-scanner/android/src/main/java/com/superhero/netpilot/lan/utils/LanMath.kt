package com.superhero.netpilot.lan.utils

import kotlin.math.abs

/**
 * Pure, JVM-testable LAN math and validation helpers (zero Android framework dependencies).
 */
object LanMath {
    private val IPV4_REGEX = Regex("^((25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1?\\d?\\d)$")
    private val HOST_REGEX = Regex("^[a-zA-Z0-9._:-]{1,253}$")
    private val TIME_REGEX = Regex("time[=<]([0-9]+(?:\\.[0-9]+)?)\\s*ms", RegexOption.IGNORE_CASE)

    fun isValidIpv4(ip: String): Boolean = IPV4_REGEX.matches(ip.trim())

    fun isValidHost(host: String): Boolean = HOST_REGEX.matches(host.trim())

    fun parsePingRttMs(output: String): Double? =
        TIME_REGEX
            .find(output)
            ?.groupValues
            ?.getOrNull(1)
            ?.toDoubleOrNull()

    fun ipv4ToInt(ip: String): Int? {
        val parts = ip.trim().split(".")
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

    fun intToIpv4(value: Int): String = "${(value ushr 24) and 255}.${(value ushr 16) and 255}.${(value ushr 8) and 255}.${value and 255}"

    fun computeJitterMs(samples: List<Double>): Double {
        if (samples.size < 2) return 0.0
        var sum = 0.0
        for (i in 0 until samples.size - 1) {
            sum += abs(samples[i + 1] - samples[i])
        }
        return sum / (samples.size - 1)
    }

    fun computeLossPercent(
        transmitted: Int,
        received: Int,
    ): Double {
        if (transmitted <= 0) return 100.0
        return ((transmitted - received).coerceAtLeast(0) * 100.0) / transmitted
    }

    fun sanitizeMacHex(macAddress: String): String? {
        val clean = macAddress.replace(Regex("[^a-fA-F0-9]"), "")
        return if (clean.length == 12) clean.uppercase() else null
    }
}
