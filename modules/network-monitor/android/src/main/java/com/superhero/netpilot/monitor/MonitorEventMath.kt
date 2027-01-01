package com.superhero.netpilot.monitor

/**
 * Pure, JVM-testable ring-buffer and event-summary helpers (zero Android framework dependencies).
 */
object MonitorEventMath {
    const val MAX_EVENTS: Int = 100

    data class MonitorEvent(
        val timestampMs: Long,
        val kind: String,
        val transport: String,
        val validated: Boolean,
        val metered: Boolean,
    )

    fun appendBounded(
        existing: List<MonitorEvent>,
        next: MonitorEvent,
        maxSize: Int = MAX_EVENTS,
    ): List<MonitorEvent> {
        val combined = existing + next
        return if (combined.size > maxSize) combined.takeLast(maxSize) else combined
    }

    fun classifyTransition(
        hasWifi: Boolean,
        hasCellular: Boolean,
        hasEthernet: Boolean,
        hasVpn: Boolean,
    ): String =
        when {
            hasVpn && hasWifi -> "vpn+wifi"
            hasVpn && hasCellular -> "vpn+cellular"
            hasVpn -> "vpn"
            hasWifi -> "wifi"
            hasCellular -> "cellular"
            hasEthernet -> "ethernet"
            else -> "other"
        }
}
