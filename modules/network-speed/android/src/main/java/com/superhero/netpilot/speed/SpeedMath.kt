package com.superhero.netpilot.speed

import kotlin.math.abs

/**
 * Pure, JVM-testable speed test math and safety cap helpers (zero Android framework dependencies).
 */
object SpeedMath {
    const val MAX_PHASE_DURATION_MS: Long = 8_000L
    const val MAX_PHASE_BYTES: Long = 250L * 1024L * 1024L // 250 MB safety cap per phase
    const val READ_BUFFER_BYTES: Int = 32 * 1024
    const val WRITE_BUFFER_BYTES: Int = 16 * 1024

    fun calculateSpeedMbps(
        bytes: Long,
        timeMs: Long,
    ): Double {
        if (bytes <= 0L || timeMs <= 0L) return 0.0
        val megabits = (bytes * 8.0) / 1_000_000.0
        val seconds = timeMs / 1_000.0
        return megabits / seconds
    }

    fun computeJitterMs(samples: List<Double>): Double {
        if (samples.size < 2) return 0.0
        var sum = 0.0
        for (i in 0 until samples.size - 1) {
            sum += abs(samples[i + 1] - samples[i])
        }
        return sum / (samples.size - 1)
    }

    fun isCloudflareHost(host: String): Boolean {
        val lower = host.lowercase()
        return lower == "speed.cloudflare.com" || lower.endsWith(".cloudflare.com")
    }

    fun isWithinBudget(
        elapsedMs: Long,
        bytesTransferred: Long,
        maxDurationMs: Long = MAX_PHASE_DURATION_MS,
        maxBytes: Long = MAX_PHASE_BYTES,
    ): Boolean = elapsedMs < maxDurationMs && bytesTransferred < maxBytes
}
