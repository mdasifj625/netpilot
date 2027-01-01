package com.superhero.netpilot.sensors

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SensorMathTest {
    @Test
    fun `featured sensor catalog covers all 11 featured sensors`() {
        val featured = SensorMath.SENSOR_TYPES.values.filter { it.featured }
        assertEquals(11, featured.size)
        assertTrue(SensorMath.metaForType(1).featured) // Accelerometer
        assertTrue(SensorMath.metaForType(6).featured) // Barometer
        assertFalse(SensorMath.metaForType(999).featured)
        assertEquals("raw", SensorMath.metaForType(999).unit)
    }

    @Test
    fun `vectorMagnitude computes 3D norm accurately`() {
        assertEquals(5.0, SensorMath.vectorMagnitude(listOf(3.0, 4.0, 0.0)), 0.001)
        assertEquals(0.0, SensorMath.vectorMagnitude(emptyList()), 0.001)
    }

    @Test
    fun `clampSamplingPeriodUs enforces safe bounds`() {
        assertEquals(10_000, SensorMath.clampSamplingPeriodUs(100))
        assertEquals(100_000, SensorMath.clampSamplingPeriodUs(100_000))
        assertEquals(1_000_000, SensorMath.clampSamplingPeriodUs(5_000_000))
    }

    @Test
    fun `accuracyLabel maps Android sensor accuracy constants`() {
        assertEquals("High", SensorMath.accuracyLabel(3))
        assertEquals("Medium", SensorMath.accuracyLabel(2))
        assertEquals("Low", SensorMath.accuracyLabel(1))
        assertEquals("Unreliable", SensorMath.accuracyLabel(0))
        assertEquals("Unknown", SensorMath.accuracyLabel(99))
    }
}
