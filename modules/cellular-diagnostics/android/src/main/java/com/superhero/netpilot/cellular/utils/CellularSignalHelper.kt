package com.superhero.netpilot.cellular.utils

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.SystemClock
import android.telephony.CellIdentityNr
import android.telephony.CellInfo
import android.telephony.CellInfoCdma
import android.telephony.CellInfoGsm
import android.telephony.CellInfoLte
import android.telephony.CellInfoNr
import android.telephony.CellInfoWcdma
import android.telephony.CellSignalStrengthLte
import android.telephony.CellSignalStrengthNr
import android.telephony.SignalStrength
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.abs

object CellularSignalHelper {
    private val lastModemScanMsBySub = ConcurrentHashMap<Int, Long>()
    private const val MODEM_SCAN_MIN_INTERVAL_MS = 5_000L

    private fun hasFineLocation(context: Context): Boolean =
        context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun hasReadPhoneState(context: Context): Boolean =
        context.checkSelfPermission(Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED

    fun requestModemScan(
        context: Context,
        telephonyManager: TelephonyManager,
        subKey: Int = -1,
    ) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        if (!hasFineLocation(context)) return
        val now = System.currentTimeMillis()
        val last = lastModemScanMsBySub[subKey] ?: 0L
        if (now - last < MODEM_SCAN_MIN_INTERVAL_MS) return
        lastModemScanMsBySub[subKey] = now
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
                        // Modem busy or throttled; callers read cached cellInfo
                    }
                },
            )
        } catch (_: SecurityException) {
            // Permission not granted; callers surface permission error
        } catch (_: Exception) {
            // Modem busy or unsupported
        }
    }

    private fun getDataNetworkTypeLabel(
        context: Context,
        telephonyManager: TelephonyManager,
    ): String {
        if (!hasReadPhoneState(context)) return "Denied"
        return try {
            CellularMath.networkTypeToLabel(telephonyManager.dataNetworkType)
        } catch (_: SecurityException) {
            "Denied"
        }
    }

    private fun getVoiceNetworkTypeLabel(
        context: Context,
        telephonyManager: TelephonyManager,
    ): String {
        if (!hasReadPhoneState(context)) return "Denied"
        return try {
            CellularMath.networkTypeToLabel(telephonyManager.voiceNetworkType)
        } catch (_: SecurityException) {
            "Denied"
        }
    }

    private fun getDataStateLabel(telephonyManager: TelephonyManager): String =
        try {
            CellularMath.dataStateToLabel(telephonyManager.dataState)
        } catch (_: SecurityException) {
            "Unknown"
        }

    private fun extractCellTimestampMs(
        cell: CellInfo,
        nowMs: Long,
    ): Long? =
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val ts = cell.timestampMillis
                if (ts > 0L) {
                    val ageMs = (SystemClock.elapsedRealtime() - ts).coerceAtLeast(0L)
                    nowMs - ageMs
                } else {
                    null
                }
            } else {
                @Suppress("DEPRECATION")
                val nanos = cell.timeStamp
                if (nanos > 0L) {
                    val ageMs = ((SystemClock.elapsedRealtimeNanos() - nanos) / 1_000_000L).coerceAtLeast(0L)
                    nowMs - ageMs
                } else {
                    null
                }
            }
        } catch (_: Exception) {
            null
        }

    private fun extractCellPlmnCandidates(cell: CellInfo): Set<String> {
        val out = mutableSetOf<String>()
        try {
            when (cell) {
                is CellInfoLte -> {
                    val id = cell.cellIdentity
                    CellularMath.normalizePlmn(id.mccString, id.mncString)?.let { out.add(it) }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        id.additionalPlmns.forEach { CellularMath.normalizeRawPlmn(it)?.let(out::add) }
                    }
                }
                is CellInfoNr -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val id = cell.cellIdentity as? CellIdentityNr
                        if (id != null) {
                            CellularMath.normalizePlmn(id.mccString, id.mncString)?.let { out.add(it) }
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                id.additionalPlmns.forEach { CellularMath.normalizeRawPlmn(it)?.let(out::add) }
                            }
                        }
                    }
                }
                is CellInfoWcdma ->
                    CellularMath
                        .normalizePlmn(cell.cellIdentity.mccString, cell.cellIdentity.mncString)
                        ?.let { out.add(it) }
                is CellInfoGsm ->
                    CellularMath
                        .normalizePlmn(cell.cellIdentity.mccString, cell.cellIdentity.mncString)
                        ?.let { out.add(it) }
            }
        } catch (_: Exception) {
            // Skip malformed cell identity
        }
        return out
    }

    private fun cellRadioTech(cell: CellInfo): String =
        when (cell) {
            is CellInfoLte -> "LTE"
            is CellInfoNr -> "NR"
            is CellInfoWcdma -> "WCDMA"
            is CellInfoGsm -> "GSM"
            is CellInfoCdma -> "CDMA"
            else -> "UNKNOWN"
        }

    private fun extractPrimaryRsrp(cell: CellInfo): Int? =
        try {
            when (cell) {
                is CellInfoLte -> CellularMath.cleanInt(cell.cellSignalStrength.rsrp)
                is CellInfoNr ->
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val sig = cell.cellSignalStrength as CellSignalStrengthNr
                        CellularMath.cleanInt(sig.ssRsrp)
                            ?: CellularMath.cleanInt(sig.csiRsrp)
                            ?: CellularMath.cleanInt(sig.dbm)
                    } else {
                        null
                    }
                is CellInfoWcdma -> CellularMath.cleanInt(cell.cellSignalStrength.dbm)
                is CellInfoGsm -> CellularMath.cleanInt(cell.cellSignalStrength.dbm)
                is CellInfoCdma -> CellularMath.cleanInt(cell.cellSignalStrength.dbm)
                else -> null
            }
        } catch (_: Exception) {
            null
        }

    private fun extractSignalStrengthRsrp(
        ss: SignalStrength?,
        expectedTech: String?,
    ): Int? {
        if (ss == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
        return try {
            for (s in ss.cellSignalStrengths) {
                when (s) {
                    is CellSignalStrengthNr -> {
                        if (!CellularMath.shouldApplyFallback(expectedTech, "NR")) continue
                        val v = CellularMath.cleanInt(s.ssRsrp) ?: CellularMath.cleanInt(s.csiRsrp)
                        if (v != null) return v
                    }
                    is CellSignalStrengthLte -> {
                        if (!CellularMath.shouldApplyFallback(expectedTech, "LTE")) continue
                        val v = CellularMath.cleanInt(s.rsrp)
                        if (v != null) return v
                    }
                }
            }
            null
        } catch (_: Exception) {
            null
        }
    }

    private fun extractCgi(cell: CellInfo): String? =
        try {
            when (cell) {
                is CellInfoLte -> {
                    val id = cell.cellIdentity
                    val tac = CellularMath.cleanInt(id.tac)
                    val ci = CellularMath.cleanInt(id.ci)
                    if (tac != null && ci != null) "${id.mccString ?: "?"}-${id.mncString ?: "?"}-$tac-$ci" else null
                }
                is CellInfoNr -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val id = cell.cellIdentity as? CellIdentityNr
                        val tac = id?.let { CellularMath.cleanInt(it.tac) }
                        val nci = id?.let { CellularMath.cleanLong(it.nci) }
                        if (id != null && tac != null && nci != null) {
                            "${id.mccString ?: "?"}-${id.mncString ?: "?"}-$tac-$nci"
                        } else {
                            null
                        }
                    } else {
                        null
                    }
                }
                else -> null
            }
        } catch (_: Exception) {
            null
        }

    fun getDetailsJson(
        context: Context,
        telephonyManager: TelephonyManager,
    ): String {
        requestModemScan(context, telephonyManager)
        val nowMs = System.currentTimeMillis()
        val array = JSONArray()

        try {
            if (!hasReadPhoneState(context)) {
                array.put(
                    JSONObject().apply {
                        put("error", "permission_denied: READ_PHONE_STATE")
                        put("isRegistered", false)
                        put("networkType", "Denied")
                    },
                )
                return array.toString()
            }
            val subManager = context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as SubscriptionManager
            val activeSubs = subManager.activeSubscriptionInfoList
            val defaultDataSubId = SubscriptionManager.getDefaultDataSubscriptionId()
            val canReadCellInfo = hasFineLocation(context)

            if (!activeSubs.isNullOrEmpty()) {
                val sortedSubs = activeSubs.sortedBy { it.simSlotIndex }
                val globalCells =
                    if (canReadCellInfo) {
                        try {
                            telephonyManager.allCellInfo ?: emptyList()
                        } catch (_: SecurityException) {
                            emptyList()
                        }
                    } else {
                        emptyList()
                    }
                val usedCgis = mutableSetOf<String>()

                for (subInfo in sortedSubs) {
                    val tmForSub = telephonyManager.createForSubscriptionId(subInfo.subscriptionId)
                    // Request modem cell cache refresh per subscription so standby SIM 2 does not go stale.
                    requestModemScan(context, tmForSub, subInfo.subscriptionId)
                    val mccStr =
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            subInfo.mccString
                        } else {
                            @Suppress("DEPRECATION")
                            subInfo.mcc.takeIf { it > 0 }?.toString()
                        }
                    val mncStr =
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            subInfo.mncString
                        } else {
                            @Suppress("DEPRECATION")
                            subInfo.mnc.takeIf { it > 0 }?.toString()
                        }
                    val simPlmn = CellularMath.normalizePlmn(mccStr, mncStr)
                    val servingPlmn = CellularMath.normalizeRawPlmn(tmForSub.networkOperator)
                    val targetPlmns = setOfNotNull(servingPlmn, simPlmn)

                    val subCells =
                        if (canReadCellInfo) {
                            try {
                                tmForSub.allCellInfo ?: emptyList()
                            } catch (_: Exception) {
                                emptyList()
                            }
                        } else {
                            emptyList()
                        }
                    val combinedPool =
                        (subCells + globalCells).filter { cell ->
                            cell.isRegistered && (extractCgi(cell) == null || extractCgi(cell) !in usedCgis)
                        }

                    val baseType = getDataNetworkTypeLabel(context, tmForSub)
                    val voiceType = getVoiceNetworkTypeLabel(context, tmForSub)
                    val dataState = getDataStateLabel(tmForSub)
                    val isRoaming =
                        try {
                            tmForSub.isNetworkRoaming
                        } catch (_: SecurityException) {
                            false
                        }
                    val expectedTech =
                        when (baseType) {
                            "5G" -> "NR"
                            "LTE" -> "LTE"
                            "3G" -> "WCDMA"
                            "3G (CDMA)" -> "CDMA"
                            "2G" -> "GSM"
                            else -> null
                        }

                    val signalStrength =
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) tmForSub.signalStrength else null
                    val ssRsrp = extractSignalStrengthRsrp(signalStrength, expectedTech)

                    // Match hierarchy: PLMN -> Radio tech -> RSRP proximity -> single-SIM fallback
                    var matchedCell =
                        combinedPool.find { cell ->
                            extractCellPlmnCandidates(cell).any { it in targetPlmns }
                        }
                    if (matchedCell == null && expectedTech != null) {
                        matchedCell = combinedPool.find { cellRadioTech(it) == expectedTech }
                    }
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
                    if (matchedCell == null && sortedSubs.size == 1) {
                        matchedCell = combinedPool.firstOrNull()
                    }

                    val entry =
                        mutableMapOf<String, Any?>(
                            "subscriptionId" to subInfo.subscriptionId,
                            "simId" to subInfo.simSlotIndex,
                            "carrier" to (
                                tmForSub.networkOperatorName.takeIf { !it.isNullOrBlank() }
                                    ?: subInfo.carrierName?.toString()
                                    ?: "Unknown"
                            ),
                            "networkType" to baseType,
                            "voiceNetworkType" to voiceType,
                            "dataState" to dataState,
                            "isRoaming" to isRoaming,
                            "radioTech" to (expectedTech ?: "UNKNOWN"),
                            "mcc" to mccStr,
                            "mnc" to mncStr,
                            "plmn" to (servingPlmn ?: simPlmn),
                            "rsrp" to null,
                            "rsrq" to null,
                            "rssi" to null,
                            "sinr" to null,
                            "cqi" to null,
                            "timingAdvance" to null,
                            "bandwidthKhz" to null,
                            "ssRsrp" to null,
                            "ssRsrq" to null,
                            "ssSinr" to null,
                            "csiRsrp" to null,
                            "csiRsrq" to null,
                            "csiSinr" to null,
                            "band" to null,
                            "pci" to null,
                            "tac" to null,
                            "cid" to null,
                            "cgi" to null,
                            "earfcn" to null,
                            "cellTimestampMs" to null,
                            "isStale" to true,
                            "signalSource" to "Unavailable",
                            "isRegistered" to (matchedCell != null),
                            "isDefaultDataSim" to (subInfo.subscriptionId == defaultDataSubId),
                            "isNrNsa" to false,
                        )

                    if (matchedCell != null) {
                        extractCgi(matchedCell)?.let { usedCgis.add(it) }
                        val cellTs = extractCellTimestampMs(matchedCell, nowMs)
                        entry["cellTimestampMs"] = cellTs
                        entry["isStale"] = CellularMath.computeIsStale(cellTs, nowMs)
                        entry["signalSource"] = "CellInfo"
                        populateResultFromCellInfo(entry, matchedCell)
                    }

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && signalStrength != null) {
                        val hasNrNeighbor =
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                                signalStrength.cellSignalStrengths.any { it is CellSignalStrengthNr }
                            } else {
                                false
                            }
                        if (entry["radioTech"] == "LTE" && hasNrNeighbor) {
                            entry["isNrNsa"] = true
                            entry["networkType"] = "5G NSA"
                        } else if (entry["radioTech"] == "NR") {
                            entry["networkType"] = "5G SA"
                        }
                        applySignalStrengthFallback(entry, signalStrength)
                    }

                    val jsonObj = JSONObject()
                    entry.forEach { (k, v) -> jsonObj.put(k, v ?: JSONObject.NULL) }
                    array.put(jsonObj)
                }
            }
        } catch (e: SecurityException) {
            array.put(
                JSONObject().apply {
                    put("error", "permission_denied: ${e.message ?: "SecurityException"}")
                    put("isRegistered", false)
                    put("networkType", "Denied")
                },
            )
        } catch (e: Exception) {
            array.put(
                JSONObject().apply {
                    put("error", e.message ?: e.javaClass.simpleName)
                    put("isRegistered", false)
                    put("networkType", "Error")
                },
            )
        }

        return array.toString()
    }

    fun getNeighborCellsJson(
        context: Context,
        telephonyManager: TelephonyManager,
    ): String {
        requestModemScan(context, telephonyManager)
        val nowMs = System.currentTimeMillis()
        val neighbors = mutableListOf<JSONObject>()

        if (!hasFineLocation(context)) return "[]"
        try {
            val cells = telephonyManager.allCellInfo ?: return "[]"
            for (cell in cells) {
                if (cell.isRegistered) continue
                val cellTs = extractCellTimestampMs(cell, nowMs)
                val isStale = CellularMath.computeIsStale(cellTs, nowMs)
                when (cell) {
                    is CellInfoLte -> {
                        val id = cell.cellIdentity
                        val sig = cell.cellSignalStrength
                        val rsrp = CellularMath.cleanInt(sig.rsrp) ?: continue
                        val earfcn = CellularMath.cleanInt(id.earfcn)
                        var band = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) id.bands.firstOrNull() else null
                        if (band == null || band == Int.MAX_VALUE) {
                            band = earfcn?.let { CellularMath.getLteBand(it) }
                        }
                        neighbors.add(
                            JSONObject().apply {
                                put("radioTech", "LTE")
                                put("pci", CellularMath.cleanInt(id.pci) ?: JSONObject.NULL)
                                put("band", CellularMath.cleanInt(band ?: Int.MAX_VALUE) ?: JSONObject.NULL)
                                put("rsrp", rsrp)
                                put("rsrq", CellularMath.cleanInt(sig.rsrq) ?: JSONObject.NULL)
                                put("earfcn", earfcn ?: JSONObject.NULL)
                                put("cellTimestampMs", cellTs ?: JSONObject.NULL)
                                put("isStale", isStale)
                            },
                        )
                    }
                    is CellInfoNr -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            val id = cell.cellIdentity as CellIdentityNr
                            val sig = cell.cellSignalStrength as CellSignalStrengthNr
                            val rsrp =
                                CellularMath.cleanInt(sig.ssRsrp)
                                    ?: CellularMath.cleanInt(sig.csiRsrp)
                                    ?: continue
                            val nrarfcn = CellularMath.cleanInt(id.nrarfcn)
                            var band =
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) id.bands.firstOrNull() else null
                            if (band == null || band == Int.MAX_VALUE) {
                                band = nrarfcn?.let { CellularMath.getNrBand(it) }
                            }
                            neighbors.add(
                                JSONObject().apply {
                                    put("radioTech", "NR")
                                    put("pci", CellularMath.cleanInt(id.pci) ?: JSONObject.NULL)
                                    put("band", CellularMath.cleanInt(band ?: Int.MAX_VALUE) ?: JSONObject.NULL)
                                    put("rsrp", rsrp)
                                    put(
                                        "rsrq",
                                        (CellularMath.cleanInt(sig.ssRsrq) ?: CellularMath.cleanInt(sig.csiRsrq))
                                            ?: JSONObject.NULL,
                                    )
                                    put("earfcn", nrarfcn ?: JSONObject.NULL)
                                    put("cellTimestampMs", cellTs ?: JSONObject.NULL)
                                    put("isStale", isStale)
                                },
                            )
                        }
                    }
                }
            }
        } catch (_: SecurityException) {
            return "[]"
        } catch (_: Exception) {
            return "[]"
        }

        val sorted =
            neighbors
                .sortedByDescending { it.optInt("rsrp", Int.MIN_VALUE) }
                .take(16)
        val out = JSONArray()
        sorted.forEach { out.put(it) }
        return out.toString()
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
                    result["rsrp"] = CellularMath.cleanInt(signal.rsrp)
                    result["rsrq"] = CellularMath.cleanInt(signal.rsrq)
                    val rawRssi = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) CellularMath.cleanInt(signal.rssi) else null
                    result["rssi"] = if (rawRssi == 0) null else rawRssi
                    result["sinr"] = CellularMath.cleanInt(signal.rssnr)
                    result["cqi"] = CellularMath.cleanInt(signal.cqi)
                    result["timingAdvance"] = CellularMath.cleanInt(signal.timingAdvance)
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        result["bandwidthKhz"] = CellularMath.cleanInt(identity.bandwidth)
                    }
                    result["pci"] = CellularMath.cleanInt(identity.pci)
                    result["tac"] = CellularMath.cleanInt(identity.tac)
                    result["cid"] = CellularMath.cleanInt(identity.ci)
                    result["mcc"] = identity.mccString ?: result["mcc"]
                    result["mnc"] = identity.mncString ?: result["mnc"]
                    val earfcn = CellularMath.cleanInt(identity.earfcn)
                    result["earfcn"] = earfcn
                    var bandLte: Int? =
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) identity.bands.firstOrNull() else null
                    if (bandLte == null || bandLte == Int.MAX_VALUE) {
                        bandLte = earfcn?.let { CellularMath.getLteBand(it) }
                    }
                    result["band"] = CellularMath.cleanInt(bandLte ?: Int.MAX_VALUE)
                    result["cgi"] = extractCgi(cellInfo)
                }
                is CellInfoNr -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val identity = cellInfo.cellIdentity as CellIdentityNr
                        val signal = cellInfo.cellSignalStrength as CellSignalStrengthNr
                        val ssRsrp = CellularMath.cleanInt(signal.ssRsrp)
                        val ssRsrq = CellularMath.cleanInt(signal.ssRsrq)
                        val ssSinr = CellularMath.cleanInt(signal.ssSinr)
                        val csiRsrp = CellularMath.cleanInt(signal.csiRsrp)
                        val csiRsrq = CellularMath.cleanInt(signal.csiRsrq)
                        val csiSinr = CellularMath.cleanInt(signal.csiSinr)

                        result["radioTech"] = "NR"
                        result["ssRsrp"] = ssRsrp
                        result["ssRsrq"] = ssRsrq
                        result["ssSinr"] = ssSinr
                        result["csiRsrp"] = csiRsrp
                        result["csiRsrq"] = csiRsrq
                        result["csiSinr"] = csiSinr
                        result["rsrp"] = ssRsrp ?: csiRsrp ?: CellularMath.cleanInt(signal.dbm)
                        result["rsrq"] = ssRsrq ?: csiRsrq
                        result["sinr"] = ssSinr ?: csiSinr
                        result["rssi"] = null
                        result["pci"] = CellularMath.cleanInt(identity.pci)
                        result["tac"] = CellularMath.cleanInt(identity.tac)
                        result["cid"] = CellularMath.cleanLong(identity.nci)
                        result["mcc"] = identity.mccString ?: result["mcc"]
                        result["mnc"] = identity.mncString ?: result["mnc"]
                        val nrarfcn = CellularMath.cleanInt(identity.nrarfcn)
                        result["earfcn"] = nrarfcn
                        var bandNr: Int? =
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) identity.bands.firstOrNull() else null
                        if (bandNr == null || bandNr == Int.MAX_VALUE) {
                            bandNr = nrarfcn?.let { CellularMath.getNrBand(it) }
                        }
                        result["band"] = CellularMath.cleanInt(bandNr ?: Int.MAX_VALUE)
                        result["cgi"] = extractCgi(cellInfo)
                    }
                }
                is CellInfoWcdma -> {
                    val identity = cellInfo.cellIdentity
                    val signal = cellInfo.cellSignalStrength
                    result["radioTech"] = "WCDMA"
                    result["rssi"] = CellularMath.cleanInt(signal.dbm)
                    result["pci"] = CellularMath.cleanInt(identity.psc)
                    result["tac"] = CellularMath.cleanInt(identity.lac)
                    result["cid"] = CellularMath.cleanInt(identity.cid)
                    result["mcc"] = identity.mccString ?: result["mcc"]
                    result["mnc"] = identity.mncString ?: result["mnc"]
                }
                is CellInfoGsm -> {
                    val identity = cellInfo.cellIdentity
                    val signal = cellInfo.cellSignalStrength
                    result["radioTech"] = "GSM"
                    result["rssi"] = CellularMath.cleanInt(signal.dbm)
                    result["tac"] = CellularMath.cleanInt(identity.lac)
                    result["cid"] = CellularMath.cleanInt(identity.cid)
                    result["mcc"] = identity.mccString ?: result["mcc"]
                    result["mnc"] = identity.mncString ?: result["mnc"]
                }
                is CellInfoCdma -> {
                    val identity = cellInfo.cellIdentity
                    val signal = cellInfo.cellSignalStrength
                    result["radioTech"] = "CDMA"
                    result["rssi"] = CellularMath.cleanInt(signal.dbm)
                    result["tac"] = CellularMath.cleanInt(identity.networkId)
                    result["cid"] = CellularMath.cleanInt(identity.basestationId)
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
        val resolvedTech = result["radioTech"] as? String
        var usedFallback = false
        try {
            for (strength in signalStrength.cellSignalStrengths) {
                when (strength) {
                    is CellSignalStrengthLte -> {
                        if (!CellularMath.shouldApplyFallback(resolvedTech, "LTE")) continue
                        if (result["sinr"] == null) {
                            CellularMath.cleanInt(strength.rssnr)?.let {
                                result["sinr"] = it
                                usedFallback = true
                            }
                        }
                        if (result["rsrq"] == null) {
                            CellularMath.cleanInt(strength.rsrq)?.let {
                                result["rsrq"] = it
                                usedFallback = true
                            }
                        }
                        if (result["rsrp"] == null) {
                            CellularMath.cleanInt(strength.rsrp)?.let {
                                result["rsrp"] = it
                                usedFallback = true
                            }
                        }
                        if (result["cqi"] == null) {
                            CellularMath.cleanInt(strength.cqi)?.let {
                                result["cqi"] = it
                                usedFallback = true
                            }
                        }
                        if (result["timingAdvance"] == null) {
                            CellularMath.cleanInt(strength.timingAdvance)?.let {
                                result["timingAdvance"] = it
                                usedFallback = true
                            }
                        }
                        if (result["rssi"] == null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            val rssi = CellularMath.cleanInt(strength.rssi)
                            if (rssi != null && rssi != 0) {
                                result["rssi"] = rssi
                                usedFallback = true
                            }
                        }
                    }
                    is CellSignalStrengthNr -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            if (!CellularMath.shouldApplyFallback(resolvedTech, "NR")) continue
                            val ssRsrp = CellularMath.cleanInt(strength.ssRsrp)
                            val ssRsrq = CellularMath.cleanInt(strength.ssRsrq)
                            val ssSinr = CellularMath.cleanInt(strength.ssSinr)
                            val csiRsrp = CellularMath.cleanInt(strength.csiRsrp)
                            val csiRsrq = CellularMath.cleanInt(strength.csiRsrq)
                            val csiSinr = CellularMath.cleanInt(strength.csiSinr)
                            if (result["ssRsrp"] == null && ssRsrp != null) {
                                result["ssRsrp"] = ssRsrp
                                usedFallback = true
                            }
                            if (result["ssRsrq"] == null && ssRsrq != null) {
                                result["ssRsrq"] = ssRsrq
                                usedFallback = true
                            }
                            if (result["ssSinr"] == null && ssSinr != null) {
                                result["ssSinr"] = ssSinr
                                usedFallback = true
                            }
                            if (result["csiRsrp"] == null && csiRsrp != null) {
                                result["csiRsrp"] = csiRsrp
                                usedFallback = true
                            }
                            if (result["csiRsrq"] == null && csiRsrq != null) {
                                result["csiRsrq"] = csiRsrq
                                usedFallback = true
                            }
                            if (result["csiSinr"] == null && csiSinr != null) {
                                result["csiSinr"] = csiSinr
                                usedFallback = true
                            }
                            if (result["sinr"] == null) {
                                (ssSinr ?: csiSinr)?.let {
                                    result["sinr"] = it
                                    usedFallback = true
                                }
                            }
                            if (result["rsrq"] == null) {
                                (ssRsrq ?: csiRsrq)?.let {
                                    result["rsrq"] = it
                                    usedFallback = true
                                }
                            }
                            if (result["rsrp"] == null) {
                                (ssRsrp ?: csiRsrp)?.let {
                                    result["rsrp"] = it
                                    usedFallback = true
                                }
                            }
                        }
                    }
                }
            }
            if (usedFallback && result["signalSource"] == "Unavailable") {
                result["signalSource"] = "SignalStrength"
            }
        } catch (_: Exception) {
            // Preserve partial fields
        }
    }
}
