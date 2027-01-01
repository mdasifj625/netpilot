package com.superhero.netpilot.cellular.utils

/**
 * Pure, unit-testable cellular math, sentinel sanitization, PLMN normalization,
 * band lookup, and fallback-matching helpers (zero Android framework dependencies).
 */
object CellularMath {
    const val DEFAULT_STALE_THRESHOLD_MS: Long = 60_000L

    fun cleanInt(value: Int): Int? = if (value == Int.MAX_VALUE || value == Int.MIN_VALUE) null else value

    fun cleanLong(value: Long): Long? = if (value == Long.MAX_VALUE || value == Long.MIN_VALUE) null else value

    fun normalizePlmn(
        mcc: String?,
        mnc: String?,
    ): String? {
        val mccNum = mcc?.trim()?.toIntOrNull() ?: return null
        val mncNum = mnc?.trim()?.toIntOrNull() ?: return null
        return "$mccNum-$mncNum"
    }

    fun normalizeRawPlmn(plmn: String?): String? {
        if (plmn.isNullOrBlank() || plmn.length < 5) return null
        return normalizePlmn(plmn.substring(0, 3), plmn.substring(3))
    }

    /**
     * Prevents cross-technology contamination on 5G NSA devices:
     * only apply SignalStrength fallback fields when the fallback's radio tech
     * matches the resolved serving cell's radio tech (or when serving tech is UNKNOWN).
     */
    fun shouldApplyFallback(
        resolvedRadioTech: String?,
        strengthRadioTech: String,
    ): Boolean {
        if (resolvedRadioTech.isNullOrBlank() || resolvedRadioTech == "UNKNOWN") return true
        return resolvedRadioTech == strengthRadioTech
    }

    fun computeIsStale(
        cellTimestampMs: Long?,
        nowMs: Long,
        maxAgeMs: Long = DEFAULT_STALE_THRESHOLD_MS,
    ): Boolean {
        if (cellTimestampMs == null || cellTimestampMs <= 0L) return true
        return (nowMs - cellTimestampMs) > maxAgeMs
    }

    fun getLteBand(earfcn: Int): Int? =
        when (earfcn) {
            in 0..599 -> 1
            in 600..1199 -> 2
            in 1200..1949 -> 3
            in 1950..2399 -> 4
            in 2400..2649 -> 5
            in 2750..3449 -> 7
            in 3450..3799 -> 8
            in 5010..5179 -> 12
            in 5180..5279 -> 13
            in 5280..5379 -> 14
            in 5730..5849 -> 17
            in 5850..5999 -> 18
            in 6000..6149 -> 19
            in 6150..6449 -> 20
            in 8040..8689 -> 25
            in 8690..9039 -> 26
            in 9210..9659 -> 28
            in 9770..9869 -> 30
            in 9870..9919 -> 31
            in 36200..36349 -> 34
            in 37750..38249 -> 38
            in 38250..38649 -> 39
            in 38650..39649 -> 40
            in 39650..41589 -> 41
            in 41590..43589 -> 42
            in 43590..45589 -> 43
            in 46790..54539 -> 46
            in 55240..56739 -> 48
            in 66436..67335 -> 66
            in 68586..68935 -> 71
            else -> null
        }

    fun getNrBand(nrarfcn: Int): Int? =
        when (nrarfcn) {
            in 422000..434000 -> 1
            in 386000..398000 -> 2
            in 361000..376000 -> 3
            in 173800..178800 -> 5
            in 524000..538000 -> 7
            in 185000..192000 -> 8
            in 145800..149200 -> 12
            in 158200..164200 -> 20
            in 386000..399000 -> 25
            in 151600..160600 -> 28
            in 514000..524000 -> 38
            in 460000..480000 -> 40
            in 499200..537999 -> 41
            in 422000..440000 -> 66
            in 123400..130400 -> 71
            in 620000..653333 -> 78
            in 653334..680000 -> 77
            in 693334..733333 -> 79
            in 2054166..2104165 -> 257
            in 2016667..2070832 -> 258
            in 2229166..2279165 -> 260
            in 2070833..2084999 -> 261
            else -> null
        }

    /**
     * Maps Android TelephonyManager.NETWORK_TYPE_* integer codes to user-friendly labels.
     * Constants match Android SDK values so this stays pure JVM-testable.
     */
    fun networkTypeToLabel(networkType: Int): String =
        when (networkType) {
            20 -> "5G" // NETWORK_TYPE_NR
            13 -> "LTE" // NETWORK_TYPE_LTE
            18 -> "Wi-Fi Call" // NETWORK_TYPE_IWLAN
            15, 10, 9, 8, 3 -> "3G" // HSPAP, HSPA, HSUPA, HSDPA, UMTS
            14, 12, 6, 5, 4 -> "3G (CDMA)" // EHRPD, EVDO_B, EVDO_A, EVDO_0, CDMA
            16, 2, 1, 11 -> "2G" // GSM, EDGE, GPRS, IDEN
            7 -> "2G (1xRTT)" // NETWORK_TYPE_1xRTT
            0 -> "Unknown"
            else -> "Unknown"
        }

    /**
     * Maps Android TelephonyManager.DATA_* integer codes to labels.
     */
    fun dataStateToLabel(dataState: Int): String =
        when (dataState) {
            2 -> "Connected" // DATA_CONNECTED
            1 -> "Connecting" // DATA_CONNECTING
            0 -> "Disconnected" // DATA_DISCONNECTED
            3 -> "Suspended" // DATA_SUSPENDED
            else -> "Unknown"
        }
}
