package com.superhero.netpilot.cellular

import android.content.Context
import android.os.Build
import android.telephony.PhoneStateListener
import android.telephony.ServiceState
import android.telephony.SignalStrength
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import com.facebook.react.bridge.ReactApplicationContext
import com.superhero.netpilot.cellular.utils.CellularSignalHelper
import com.superhero.netpilot.cellular.utils.NetworkDetailsMapper
import org.json.JSONObject
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference

class CellularDiagnosticsModule(
    reactContext: ReactApplicationContext,
) : NativeCellularDiagnosticsSpec(reactContext) {
    private val appContext: Context = reactContext.applicationContext
    private val telephonyManager: TelephonyManager? by lazy {
        appContext.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
    }

    private val listenerExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private val latestEventRef =
        AtomicReference<String>(
            JSONObject()
                .apply {
                    put("timestamp", 0L)
                    put("listening", false)
                }.toString(),
        )

    private var activeCallback: Any? = null

    @Volatile
    private var isListening: Boolean = false

    override fun getName(): String = NAME

    override fun getCellularDetailsJson(): String {
        val tm = telephonyManager ?: return "[]"
        return CellularSignalHelper.getDetailsJson(appContext, tm)
    }

    override fun getNeighborCellsJson(): String {
        val tm = telephonyManager ?: return "[]"
        return CellularSignalHelper.getNeighborCellsJson(appContext, tm)
    }

    override fun getNetworkDetailsJson(): String = NetworkDetailsMapper.getNetworkDetailsJson(appContext)

    override fun getLatestSignalEventJson(): String = latestEventRef.get()

    override fun startSignalListener() {
        val tm = telephonyManager ?: return
        if (isListening) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val callback =
                    object :
                        TelephonyCallback(),
                        TelephonyCallback.SignalStrengthsListener,
                        TelephonyCallback.ServiceStateListener {
                        override fun onSignalStrengthsChanged(signalStrength: SignalStrength) {
                            recordEvent("signal_strength")
                        }

                        override fun onServiceStateChanged(serviceState: ServiceState) {
                            recordEvent("service_state")
                        }
                    }
                tm.registerTelephonyCallback(listenerExecutor, callback)
                activeCallback = callback
                isListening = true
            } else {
                @Suppress("DEPRECATION")
                val listener =
                    object : PhoneStateListener() {
                        @Deprecated("Deprecated in Java")
                        override fun onSignalStrengthsChanged(signalStrength: SignalStrength?) {
                            recordEvent("signal_strength")
                        }

                        @Deprecated("Deprecated in Java")
                        override fun onServiceStateChanged(serviceState: ServiceState?) {
                            recordEvent("service_state")
                        }
                    }
                @Suppress("DEPRECATION")
                tm.listen(
                    listener,
                    PhoneStateListener.LISTEN_SIGNAL_STRENGTHS or PhoneStateListener.LISTEN_SERVICE_STATE,
                )
                activeCallback = listener
                isListening = true
            }
        } catch (e: SecurityException) {
            latestEventRef.set(
                JSONObject()
                    .apply {
                        put("timestamp", System.currentTimeMillis())
                        put("listening", false)
                        put("error", "permission_denied: ${e.message ?: "SecurityException"}")
                    }.toString(),
            )
        } catch (e: Exception) {
            latestEventRef.set(
                JSONObject()
                    .apply {
                        put("timestamp", System.currentTimeMillis())
                        put("listening", false)
                        put("error", e.message ?: e.javaClass.simpleName)
                    }.toString(),
            )
        }
    }

    override fun stopSignalListener() {
        val tm = telephonyManager
        val cb = activeCallback
        activeCallback = null
        isListening = false
        if (tm == null || cb == null) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (cb is TelephonyCallback) {
                    tm.unregisterTelephonyCallback(cb)
                }
            } else {
                @Suppress("DEPRECATION")
                if (cb is PhoneStateListener) {
                    tm.listen(cb, PhoneStateListener.LISTEN_NONE)
                }
            }
        } catch (_: Exception) {
            // Already unregistered or system detached
        }
    }

    override fun invalidate() {
        stopSignalListener()
        listenerExecutor.shutdownNow()
        super.invalidate()
    }

    private fun recordEvent(eventType: String) {
        val payload =
            JSONObject().apply {
                put("timestamp", System.currentTimeMillis())
                put("listening", isListening)
                put("eventType", eventType)
            }
        latestEventRef.set(payload.toString())
    }

    companion object {
        const val NAME = "NetPilotCellularDiagnostics"
    }
}
