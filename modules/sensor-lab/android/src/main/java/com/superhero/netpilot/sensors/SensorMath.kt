package com.superhero.netpilot.sensors

import kotlin.math.sqrt

/**
 * Pure, JVM-testable sensor catalog classification and magnitude math (zero Android framework dependencies).
 */
object SensorMath {
    data class SensorMeta(
        val key: String,
        val label: String,
        val unit: String,
        val featured: Boolean,
    )

    // Android Sensor.TYPE_* constants kept here so SensorMath stays pure JVM-testable.
    val SENSOR_TYPES: Map<Int, SensorMeta> =
        mapOf(
            1 to SensorMeta("accelerometer", "Accelerometer", "m/s²", true),
            4 to SensorMeta("gyroscope", "Gyroscope", "rad/s", true),
            2 to SensorMeta("magnetometer", "Magnetometer", "µT", true),
            5 to SensorMeta("light", "Ambient light", "lx", true),
            8 to SensorMeta("proximity", "Proximity", "cm", true),
            6 to SensorMeta("pressure", "Barometer", "hPa", true),
            9 to SensorMeta("gravity", "Gravity", "m/s²", true),
            10 to SensorMeta("linear_acceleration", "Linear acceleration", "m/s²", true),
            11 to SensorMeta("rotation_vector", "Rotation vector", "unit", true),
            19 to SensorMeta("step_counter", "Step counter", "steps", true),
            13 to SensorMeta("ambient_temperature", "Ambient temperature", "°C", true),
            12 to SensorMeta("relative_humidity", "Relative humidity", "%", false),
            14 to SensorMeta("magnetic_uncalibrated", "Magnetometer (uncal.)", "µT", false),
            15 to SensorMeta("game_rotation_vector", "Game rotation vector", "unit", false),
            16 to SensorMeta("gyroscope_uncalibrated", "Gyroscope (uncal.)", "rad/s", false),
            18 to SensorMeta("step_detector", "Step detector", "event", false),
            20 to SensorMeta("geomagnetic_rotation", "Geomagnetic rotation", "unit", false),
            21 to SensorMeta("heart_rate", "Heart rate", "bpm", false),
            35 to SensorMeta("accelerometer_uncalibrated", "Accelerometer (uncal.)", "m/s²", false),
        )

    fun metaForType(typeInt: Int): SensorMeta = SENSOR_TYPES[typeInt] ?: SensorMeta("type_$typeInt", "Sensor type $typeInt", "raw", false)

    fun vectorMagnitude(values: List<Double>): Double {
        if (values.isEmpty()) return 0.0
        var sumSq = 0.0
        for (v in values) {
            sumSq += v * v
        }
        return sqrt(sumSq)
    }

    fun clampSamplingPeriodUs(requestedUs: Int): Int = requestedUs.coerceIn(10_000, 1_000_000)

    fun accuracyLabel(accuracy: Int): String =
        when (accuracy) {
            3 -> "High"
            2 -> "Medium"
            1 -> "Low"
            0 -> "Unreliable"
            -1 -> "No contact"
            else -> "Unknown"
        }
}
