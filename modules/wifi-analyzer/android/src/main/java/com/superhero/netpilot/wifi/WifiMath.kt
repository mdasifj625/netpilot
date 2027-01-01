package com.superhero.netpilot.wifi

/**
 * Pure, JVM-testable Wi-Fi frequency/channel/band/SSID helpers (zero Android framework dependencies).
 */
object WifiMath {
    fun calculateChannel(frequencyMhz: Int): Int =
        when {
            frequencyMhz == 2484 -> 14
            frequencyMhz in 2412..2472 -> (frequencyMhz - 2407) / 5
            frequencyMhz in 5180..5885 -> (frequencyMhz - 5000) / 5
            frequencyMhz in 5955..7115 -> (frequencyMhz - 5950) / 5
            else -> 0
        }

    fun getBandLabel(frequencyMhz: Int): String =
        when {
            frequencyMhz in 2400..2499 -> "2.4 GHz"
            frequencyMhz in 4900..5899 -> "5 GHz"
            frequencyMhz in 5925..7125 -> "6 GHz"
            else -> "Unknown"
        }

    fun channelWidthCodeToMhz(widthCode: Int): Int =
        when (widthCode) {
            0 -> 20 // CHANNEL_WIDTH_20MHZ
            1 -> 40 // CHANNEL_WIDTH_40MHZ
            2 -> 80 // CHANNEL_WIDTH_80MHZ
            3, 4 -> 160 // CHANNEL_WIDTH_160MHZ, CHANNEL_WIDTH_80MHZ_PLUS_MHZ
            5 -> 320 // CHANNEL_WIDTH_320MHZ (API 33+)
            else -> 20
        }

    fun normalizeSsid(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        val cleaned = raw.removeSurrounding("\"").trim()
        if (cleaned.isEmpty() || cleaned == "<unknown ssid>") return null
        return cleaned
    }
}
