package com.superhero.netpilot.cellular

import android.content.Context
import android.telephony.TelephonyManager
import com.superhero.netpilot.cellular.utils.CellularSignalHelper
import com.superhero.netpilot.cellular.utils.NetworkDetailsMapper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CellularDiagnosticsModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val telephonyManager: TelephonyManager
        get() = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager

    override fun definition() =
        ModuleDefinition {
            Name("CellularDiagnostics")

            Function("getCellularDetails") {
                return@Function CellularSignalHelper.getDetailsMap(context, telephonyManager)
            }

            Function("getNeighborCells") {
                return@Function CellularSignalHelper.getNeighborCells(context, telephonyManager)
            }

            Function("getNetworkDetails") {
                return@Function NetworkDetailsMapper.getNetworkDetailsMap(context)
            }
        }
}
