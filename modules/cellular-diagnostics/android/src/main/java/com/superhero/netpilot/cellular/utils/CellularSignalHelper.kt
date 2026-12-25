package com.superhero.netpilot.cellular.utils

import android.content.Context
import android.os.Build
import android.telephony.CellIdentityNr
import android.telephony.CellInfo
import android.telephony.CellInfoGsm
import android.telephony.CellInfoLte
import android.telephony.CellInfoNr
import android.telephony.CellInfoWcdma
import android.telephony.CellSignalStrengthLte
import android.telephony.CellSignalStrengthNr
import android.telephony.SignalStrength
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import kotlin.math.abs

object CellularSignalHelper {
    @Volatile
    private var lastModemScanMs: Long = 0L
    private const val MODEM_SCAN_MIN_INTERVAL_MS = 5000L

    private fun cleanInt(value: Int): Int? = if (value == Int.MAX_VALUE || value == Int.MIN_VALUE) null else value

    private fun cleanLong(value: Long): Long? = if (value == Long.MAX_VALUE || value == Long.MIN_VALUE) null else value

    fun requestModemScan(
        context: Context,
        telephonyManager: TelephonyManager,
    ) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        val now = System.currentTimeMillis()
        if (now - lastModemScanMs < MODEM_SCAN_MIN_INTERVAL_MS) return
        lastModemScanMs = now
        try {
            telephonyManager.requestCellInfoUpdate(
                context.mainExecutor,
                object : TelephonyManager.CellInfoCallback() {
                    override fun onCellInfo(cellInfo: MutableList<CellInfo>) {
                        // System cache refreshed
                    }

                    override fun onError(
                        errorCode: Int,
                        detail: Throwable?,
                    ) {
                        // Ignored; callers read cached cellInfo
                    }
                },
            )
        } catch (_: SecurityException) {
            // Permission not granted
        } catch (_: Exception) {
            // Modem busy or unsupported
        }
    }

    fun getNetworkTypeName(telephonyManager: TelephonyManager): String =
        try {
            when (telephonyManager.dataNetworkType) {
                TelephonyManager.NETWORK_TYPE_NR -> "5G"
                TelephonyManager.NETWORK_TYPE_LTE -> "LTE"
                TelephonyManager.NETWORK_TYPE_HSDPA,
                TelephonyManager.NETWORK_TYPE_HSPA,
                TelephonyManager.NETWORK_TYPE_HSUPA,
                TelephonyManager.NETWORK_TYPE_HSPAP,
                TelephonyManager.NETWORK_TYPE_UMTS,
                -> "3G"
                TelephonyManager.NETWORK_TYPE_GPRS,
                TelephonyManager.NETWORK_TYPE_EDGE,
                TelephonyManager.NETWORK_TYPE_GSM,
                -> "2G"
                TelephonyManager.NETWORK_TYPE_IWLAN -> "Wi-Fi Call"
                TelephonyManager.NETWORK_TYPE_UNKNOWN -> "Unknown"
                else -> "Unknown"
            }
        } catch (_: SecurityException) {
            "Denied"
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
            in 620000..680000 -> 77
            in 620000..653333 -> 78
            in 693334..733333 -> 79
            in 2054166..2104165 -> 257
            in 2016667..2070832 -> 258
            in 2229166..2279165 -> 260
            in 2070833..2084999 -> 261
            else -> null
        }

    private fun extractCellPlmnCandidates(cell: CellInfo): Set<String> {
        val out = mutableSetOf<String>()
        try {
            when (cell) {
                is CellInfoLte -> {
                    val id = cell.cellIdentity
                    normalizePlmn(id.mccString, id.mncString)?.let { out.add(it) }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        id.additionalPlmns.forEach { normalizeRawPlmn(it)?.let(out::add) }
                    }
                }
                is CellInfoNr -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val id = cell.cellIdentity as? CellIdentityNr
                        if (id != null) {
                            normalizePlmn(id.mccString, id.mncString)?.let { out.add(it) }
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                id.additionalPlmns.forEach { normalizeRawPlmn(it)?.let(out::add) }
                            }
                        }
                    }
                }
                is CellInfoWcdma -> normalizePlmn(cell.cellIdentity.mccString, cell.cellIdentity.mncString)?.let { out.add(it) }
                is CellInfoGsm -> normalizePlmn(cell.cellIdentity.mccString, cell.cellIdentity.mncString)?.let { out.add(it) }
            }
        } catch (_: Exception) {
        }
        return out
    }

    private fun normalizePlmn(
        mcc: String?,
        mnc: String?,
    ): String? {
        val mccNum = mcc?.trim()?.toIntOrNull() ?: return null
        val mncNum = mnc?.trim()?.toIntOrNull() ?: return null
        return "$mccNum-$mncNum"
    }

    private fun normalizeRawPlmn(plmn: String?): String? {
        if (plmn.isNullOrBlank() || plmn.length < 5) return null
        return normalizePlmn(plmn.substring(0, 3), plmn.substring(3))
    }

    private fun cellRadioTech(cell: CellInfo): String =
        when (cell) {
            is CellInfoLte -> "LTE"
            is CellInfoNr -> "NR"
            is CellInfoWcdma -> "WCDMA"
            is CellInfoGsm -> "GSM"
            else -> "UNKNOWN"
        }

    private fun extractPrimaryRsrp(cell: CellInfo): Int? =
        try {
            when (cell) {
                is CellInfoLte -> cleanInt(cell.cellSignalStrength.rsrp)
                is CellInfoNr ->
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val sig = cell.cellSignalStrength as CellSignalStrengthNr
                        cleanInt(sig.ssRsrp) ?: cleanInt(sig.csiRsrp) ?: cleanInt(sig.dbm)
                    } else {
                        null
                    }
                is CellInfoWcdma -> cleanInt(cell.cellSignalStrength.dbm)
                is CellInfoGsm -> cleanInt(cell.cellSignalStrength.dbm)
                else -> null
            }
        } catch (_: Exception) {
            null
        }

    private fun extractSignalStrengthRsrp(ss: SignalStrength?): Int? {
        if (ss == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
        return try {
            for (s in ss.cellSignalStrengths) {
                when (s) {
                    is CellSignalStrengthNr -> {
                        val v = cleanInt(s.ssRsrp) ?: cleanInt(s.csiRsrp)
                        if (v != null) return v
                    }
                    is CellSignalStrengthLte -> {
                        val v = cleanInt(s.rsrp)
                        if (v != null) return v
                    }
                }
            }
            null
        } catch (_: Exception) {
            null
        }
    }

    fun getDetailsMap(
        context: Context,
        telephonyManager: TelephonyManager,
    ): List<Map<String, Any?>> {
        requestModemScan(context, telephonyManager)
        val results = mutableListOf<Map<String, Any?>>()

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                val subManager = context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as SubscriptionManager
                val activeSubs = subManager.activeSubscriptionInfoList
                val defaultDataSubId = SubscriptionManager.getDefaultDataSubscriptionId()

                if (activeSubs != null && activeSubs.isNotEmpty()) {
                    val sortedSubs = activeSubs.sortedBy { it.simSlotIndex }
                    val globalCells =
                        try {
                            telephonyManager.allCellInfo ?: emptyList()
                        } catch (_: SecurityException) {
                            emptyList()
                        }
                    val usedCgis = mutableSetOf<String>()

                    // Gather candidates per subscription first
                    for (subInfo in sortedSubs) {
                        val tmForSub = telephonyManager.createForSubscriptionId(subInfo.subscriptionId)
                        val simPlmn =
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                                normalizePlmn(subInfo.mccString, subInfo.mncString)
                            } else {
                                @Suppress("DEPRECATION")
                                normalizePlmn(subInfo.mcc.toString(), subInfo.mnc.toString())
                            }
                        val servingPlmn = normalizeRawPlmn(tmForSub.networkOperator)
                        val targetPlmns = setOfNotNull(servingPlmn, simPlmn)

                        val subCells =
                            try {
                                tmForSub.allCellInfo ?: emptyList()
                            } catch (_: Exception) {
                                emptyList()
                            }
                        val combinedPool =
                            (subCells + globalCells).filter { cell ->
                                cell.isRegistered && (extractCgi(cell) == null || extractCgi(cell) !in usedCgis)
                            }

                        val baseType = getNetworkTypeName(tmForSub)
                        val expectedTech =
                            when (baseType) {
                                "5G" -> "NR"
                                "LTE" -> "LTE"
                                "3G" -> "WCDMA"
                                "2G" -> "GSM"
                                else -> null
                            }

                        val signalStrength =
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) tmForSub.signalStrength else null
                        val ssRsrp = extractSignalStrengthRsrp(signalStrength)

                        // Match hierarchy:
                        // 1. Serving or Home PLMN match (handles leading zeros + additionalPlmns + roaming/MVNO)
                        var matchedCell =
                            combinedPool.find { cell ->
                                extractCellPlmnCandidates(cell).any { it in targetPlmns }
                            }

                        // 2. Radio tech match if PLMN didn't match (e.g. OEM hides MCC/MNC on SIM 1 or SIM 2)
                        if (matchedCell == null && expectedTech != null) {
                            matchedCell = combinedPool.find { cellRadioTech(it) == expectedTech }
                        }

                        // 3. RSRP proximity match against this SIM's SignalStrength
                        if (matchedCell == null && ssRsrp != null) {
                            matchedCell =
                                combinedPool
                                    .mapNotNull { cell ->
                                        val r = extractPrimaryRsrp(cell)
                                        if (r != null) cell to abs(r - ssRsrp) else null
                                    }.filter { it.second <= 8 }
                                    .minByOrNull { it.second }
                                    ?.first
                        }

                        // 4. Single-SIM fallback
                        if (matchedCell == null && sortedSubs.size == 1) {
                            matchedCell = combinedPool.firstOrNull()
                        }

                        val result =
                            mutableMapOf<String, Any?>(
                                "carrier" to (
                                    tmForSub.networkOperatorName.takeIf { !it.isNullOrBlank() }
                                        ?: subInfo.carrierName?.toString()
                                        ?: "Unknown"
                                ),
                                "networkType" to baseType,
                                "radioTech" to (expectedTech ?: "UNKNOWN"),
                                "rsrp" to null,
                                "rsrq" to null,
                                "rssi" to null,
                                "sinr" to null,
                                "band" to null,
                                "pci" to null,
                                "tac" to null,
                                "cid" to null,
                                "cgi" to null,
                                "earfcn" to null,
                                "isRegistered" to (matchedCell != null),
                                "simId" to subInfo.simSlotIndex,
                                "isDefaultDataSim" to (subInfo.subscriptionId == defaultDataSubId),
                                "isNrNsa" to false,
                            )

                        if (matchedCell != null) {
                            extractCgi(matchedCell)?.let { usedCgis.add(it) }
                            populateResultFromCellInfo(result, matchedCell)
                        }

                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && signalStrength != null) {
                            val hasNrNeighbor =
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                                    signalStrength.cellSignalStrengths.any { it is CellSignalStrengthNr }
                                } else {
                                    false
                                }
                            if (result["radioTech"] == "LTE" && hasNrNeighbor) {
                                result["isNrNsa"] = true
                                result["networkType"] = "5G NSA"
                            } else if (result["radioTech"] == "NR") {
                                result["networkType"] = "5G SA"
                            }
                            applySignalStrengthFallback(result, signalStrength)
                        }

                        results.add(result)
                    }
                    return results
                }
            }
        } catch (e: Exception) {
            results.add(mapOf("error" to e.message, "isRegistered" to false, "networkType" to "Error"))
        }

        return results
    }

    fun getNeighborCells(
        context: Context,
        telephonyManager: TelephonyManager,
    ): List<Map<String, Any?>> {
        requestModemScan(context, telephonyManager)
        val neighbors = mutableListOf<Map<String, Any?>>()
        try {
            val cells = telephonyManager.allCellInfo ?: return emptyList()
            for (cell in cells) {
                if (cell.isRegistered) continue
                when (cell) {
                    is CellInfoLte -> {
                        val id = cell.cellIdentity
                        val sig = cell.cellSignalStrength
                        val rsrp = cleanInt(sig.rsrp)
                        val earfcn = cleanInt(id.earfcn)
                        var band = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) id.bands.firstOrNull() else null
                        if (band == null || band == Int.MAX_VALUE) {
                            band = earfcn?.let { getLteBand(it) }
                        }
                        if (rsrp != null) {
                            neighbors.add(
                                mapOf(
                                    "radioTech" to "LTE",
                                    "pci" to cleanInt(id.pci),
                                    "band" to cleanInt(band ?: Int.MAX_VALUE),
                                    "rsrp" to rsrp,
                                    "rsrq" to cleanInt(sig.rsrq),
                                    "earfcn" to earfcn,
                                ),
                            )
                        }
                    }
                    is CellInfoNr -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            val id = cell.cellIdentity as CellIdentityNr
                            val sig = cell.cellSignalStrength as CellSignalStrengthNr
                            val rsrp = cleanInt(sig.ssRsrp) ?: cleanInt(sig.csiRsrp)
                            val nrarfcn = cleanInt(id.nrarfcn)
                            var band = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) id.bands.firstOrNull() else null
                            if (band == null || band == Int.MAX_VALUE) {
                                band = nrarfcn?.let { getNrBand(it) }
                            }
                            if (rsrp != null) {
                                neighbors.add(
                                    mapOf(
                                        "radioTech" to "NR",
                                        "pci" to cleanInt(id.pci),
                                        "band" to cleanInt(band ?: Int.MAX_VALUE),
                                        "rsrp" to rsrp,
                                        "rsrq" to (cleanInt(sig.ssRsrq) ?: cleanInt(sig.csiRsrq)),
                                        "earfcn" to nrarfcn,
                                    ),
                                )
                            }
                        }
                    }
                }
            }
        } catch (_: SecurityException) {
            return emptyList()
        } catch (_: Exception) {
            return emptyList()
        }
        return neighbors.sortedByDescending { (it["rsrp"] as? Int) ?: Int.MIN_VALUE }.take(12)
    }

    private fun extractCgi(cell: CellInfo): String? =
        try {
            when (cell) {
                is CellInfoLte -> {
                    val id = cell.cellIdentity
                    "${id.mccString}-${id.mncString}-${id.tac}-${id.ci}"
                }
                is CellInfoNr -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val id = cell.cellIdentity as? CellIdentityNr
                        id?.let { "${it.mccString}-${it.mncString}-${it.tac}-${it.nci}" }
                    } else {
                        null
                    }
                }
                else -> null
            }
        } catch (_: Exception) {
            null
        }

    private fun populateResultFromCellInfo(
        result: MutableMap<String, Any?>,
        cellInfo: CellInfo,
    ) {
        try {
            when (cellInfo) {
                is CellInfoLte -> {
                    val identity = cellInfo.cellIdentity
                    val signal = cellInfo.cellSignalStrength
                    result["radioTech"] = "LTE"
                    result["rsrp"] = cleanInt(signal.rsrp)
                    result["rsrq"] = cleanInt(signal.rsrq)
                    val rawRssi = cleanInt(signal.rssi)
                    result["rssi"] = if (rawRssi == 0) null else rawRssi
                    result["sinr"] = cleanInt(signal.rssnr)
                    result["pci"] = cleanInt(identity.pci)
                    result["tac"] = cleanInt(identity.tac)
                    result["cid"] = cleanInt(identity.ci)
                    val earfcn = cleanInt(identity.earfcn)
                    result["earfcn"] = earfcn
                    var bandLte: Int? =
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                            identity.bands.firstOrNull()
                        } else {
                            null
                        }
                    if (bandLte == null || bandLte == Int.MAX_VALUE) {
                        bandLte = earfcn?.let { getLteBand(it) }
                    }
                    result["band"] = cleanInt(bandLte ?: Int.MAX_VALUE)
                    val ci = cleanInt(identity.ci)
                    val tac = cleanInt(identity.tac)
                    if (ci != null && tac != null) {
                        result["cgi"] = "${identity.mccString ?: "?"}-${identity.mncString ?: "?"}-$tac-$ci"
                    }
                }
                is CellInfoNr -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val identity = cellInfo.cellIdentity as CellIdentityNr
                        val signal = cellInfo.cellSignalStrength as CellSignalStrengthNr
                        result["radioTech"] = "NR"
                        result["rsrp"] = cleanInt(signal.ssRsrp) ?: cleanInt(signal.csiRsrp) ?: cleanInt(signal.dbm)
                        result["rsrq"] = cleanInt(signal.ssRsrq) ?: cleanInt(signal.csiRsrq)
                        result["sinr"] = cleanInt(signal.ssSinr) ?: cleanInt(signal.csiSinr)
                        result["rssi"] = null
                        result["pci"] = cleanInt(identity.pci)
                        result["tac"] = cleanInt(identity.tac)
                        result["cid"] = cleanLong(identity.nci)
                        val nrarfcn = cleanInt(identity.nrarfcn)
                        result["earfcn"] = nrarfcn
                        var bandNr: Int? =
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                identity.bands.firstOrNull()
                            } else {
                                null
                            }
                        if (bandNr == null || bandNr == Int.MAX_VALUE) {
                            bandNr = nrarfcn?.let { getNrBand(it) }
                        }
                        result["band"] = cleanInt(bandNr ?: Int.MAX_VALUE)
                        val nci = cleanLong(identity.nci)
                        val tac = cleanInt(identity.tac)
                        if (nci != null && tac != null) {
                            result["cgi"] = "${identity.mccString ?: "?"}-${identity.mncString ?: "?"}-$tac-$nci"
                        }
                    }
                }
                is CellInfoWcdma -> {
                    val identity = cellInfo.cellIdentity
                    val signal = cellInfo.cellSignalStrength
                    result["radioTech"] = "WCDMA"
                    result["rssi"] = cleanInt(signal.dbm)
                    result["pci"] = cleanInt(identity.psc)
                    result["tac"] = cleanInt(identity.lac)
                    result["cid"] = cleanInt(identity.cid)
                }
                is CellInfoGsm -> {
                    val identity = cellInfo.cellIdentity
                    val signal = cellInfo.cellSignalStrength
                    result["radioTech"] = "GSM"
                    result["rssi"] = cleanInt(signal.dbm)
                    result["tac"] = cleanInt(identity.lac)
                    result["cid"] = cleanInt(identity.cid)
                }
            }
        } catch (_: Exception) {
            // Preserve partial fields
        }
    }

    private fun applySignalStrengthFallback(
        result: MutableMap<String, Any?>,
        signalStrength: SignalStrength,
    ) {
        try {
            val strengths = signalStrength.cellSignalStrengths
            for (strength in strengths) {
                when (strength) {
                    is CellSignalStrengthLte -> {
                        if (result["sinr"] == null) result["sinr"] = cleanInt(strength.rssnr)
                        if (result["rsrq"] == null) result["rsrq"] = cleanInt(strength.rsrq)
                        if (result["rsrp"] == null) result["rsrp"] = cleanInt(strength.rsrp)
                        val rssi = cleanInt(strength.rssi)
                        if (result["rssi"] == null && rssi != 0) result["rssi"] = rssi
                    }
                    is CellSignalStrengthNr -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            if (result["sinr"] == null) {
                                result["sinr"] = cleanInt(strength.ssSinr) ?: cleanInt(strength.csiSinr)
                            }
                            if (result["rsrq"] == null) {
                                result["rsrq"] = cleanInt(strength.ssRsrq) ?: cleanInt(strength.csiRsrq)
                            }
                            if (result["rsrp"] == null) {
                                result["rsrp"] = cleanInt(strength.ssRsrp) ?: cleanInt(strength.csiRsrp)
                            }
                        }
                    }
                }
            }
        } catch (_: Exception) {
            // Ignore fallback error
        }
    }
}
