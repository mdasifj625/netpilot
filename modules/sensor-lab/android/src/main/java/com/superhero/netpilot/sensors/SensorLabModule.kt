package com.superhero.netpilot.sensors

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.HandlerThread
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.atomic.AtomicLong
import java.util.concurrent.atomic.AtomicReference

class SensorLabModule(
    reactContext: ReactApplicationContext,
) : NativeSensorLabSpec(reactContext),
    SensorEventListener {
    private val appContext: Context = reactContext.applicationContext
    private val sensorManager: SensorManager? by lazy {
        appContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    }

    private var handlerThread: HandlerThread? = null
    private var sensorHandler: Handler? = null
    private var activeSensor: Sensor? = null
    private val lastEmitMs = AtomicLong(0L)
    private val latestReadingRef = AtomicReference<String>("null")

    override fun getName(): String = NAME

    override fun addListener(eventName: String) {
        // Required for NativeEventEmitter compatibility
    }

    override fun removeListeners(count: Double) {
        // Required for NativeEventEmitter compatibility
    }

    override fun getSensorCatalogJson(): String {
        val sm = sensorManager ?: return "[]"
        val out = JSONArray()
        try {
            val sensors = sm.getSensorList(Sensor.TYPE_ALL) ?: return "[]"
            for (sensor in sensors) {
                val meta = SensorMath.metaForType(sensor.type)
                out.put(
                    JSONObject().apply {
                        put("type", sensor.type)
                        put("key", meta.key)
                        put("label", meta.label)
                        put("unit", meta.unit)
                        put("featured", meta.featured)
                        put("name", sensor.name ?: meta.label)
                        put("vendor", sensor.vendor ?: "Unknown")
                        put("version", sensor.version)
                        put("powerMa", sensor.power.toDouble())
                        put("resolution", sensor.resolution.toDouble())
                        put("maxRange", sensor.maximumRange.toDouble())
                        put("minDelayUs", sensor.minDelay)
                        put("isWakeUp", sensor.isWakeUpSensor)
                    },
                )
            }
        } catch (_: Exception) {
            return "[]"
        }
        return out.toString()
    }

    override fun startListening(
        sensorType: Double,
        samplingPeriodUs: Double,
    ): Boolean {
        val sm = sensorManager ?: return false
        stopListening()
        val sensor = sm.getDefaultSensor(sensorType.toInt()) ?: return false
        return try {
            val thread = HandlerThread("NetPilotSensorLab").apply { start() }
            val handler = Handler(thread.looper)
            handlerThread = thread
            sensorHandler = handler
            activeSensor = sensor
            val period = SensorMath.clampSamplingPeriodUs(samplingPeriodUs.toInt())
            val registered = sm.registerListener(this, sensor, period, handler)
            if (!registered) {
                stopListening()
            }
            registered
        } catch (_: SecurityException) {
            stopListening()
            false
        } catch (_: Exception) {
            stopListening()
            false
        }
    }

    override fun stopListening() {
        val sm = sensorManager
        if (sm != null && activeSensor != null) {
            try {
                sm.unregisterListener(this)
            } catch (_: Exception) {
                // Already unregistered
            }
        }
        activeSensor = null
        handlerThread?.quitSafely()
        handlerThread = null
        sensorHandler = null
    }

    override fun getLatestReadingJson(): String = latestReadingRef.get()

    override fun onSensorChanged(event: SensorEvent?) {
        event ?: return
        val now = System.currentTimeMillis()
        val valuesList = event.values.map { it.toDouble() }
        val meta = SensorMath.metaForType(event.sensor.type)
        val magnitude = SensorMath.vectorMagnitude(valuesList)
        val json =
            JSONObject()
                .apply {
                    put("type", event.sensor.type)
                    put("key", meta.key)
                    put("label", meta.label)
                    put("unit", meta.unit)
                    put("values", JSONArray(valuesList))
                    put("magnitude", magnitude)
                    put("accuracy", SensorMath.accuracyLabel(event.accuracy))
                    put("timestampMs", now)
                }.toString()
        latestReadingRef.set(json)

        // Throttle JS bridge events to ~10 Hz to avoid jank.
        val prev = lastEmitMs.get()
        if (now - prev >= 100L && lastEmitMs.compareAndSet(prev, now)) {
            try {
                reactApplicationContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit(
                        "onSensorReading",
                        Arguments.createMap().apply {
                            putString("payloadJson", json)
                        },
                    )
            } catch (_: Exception) {
                // JS bridge tearing down
            }
        }
    }

    override fun onAccuracyChanged(
        sensor: Sensor?,
        accuracy: Int,
    ) {
        // Reflected in subsequent onSensorChanged accuracy label
    }

    override fun invalidate() {
        stopListening()
        super.invalidate()
    }

    companion object {
        const val NAME = "NetPilotSensorLab"
    }
}
