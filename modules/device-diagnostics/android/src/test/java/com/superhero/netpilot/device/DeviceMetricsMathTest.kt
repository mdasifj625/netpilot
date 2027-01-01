package com.superhero.netpilot.device

import android.os.BatteryManager
import android.os.PowerManager
import android.view.Display
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DeviceMetricsMathTest {
    @Test
    fun cleanBatterySentinelsReturnNull() {
        assertNull(DeviceMetricsMath.cleanBatteryInt(Int.MIN_VALUE))
        assertNull(DeviceMetricsMath.cleanBatteryInt(Int.MAX_VALUE))
        assertNull(DeviceMetricsMath.cleanBatteryInt(0))
        assertEquals(-450000, DeviceMetricsMath.cleanBatteryInt(-450000))
        assertNull(DeviceMetricsMath.cleanBatteryLong(0L))
        assertNull(DeviceMetricsMath.cleanBatteryLong(Long.MIN_VALUE))
        assertEquals(15000000L, DeviceMetricsMath.cleanBatteryLong(15000000L))
    }

    @Test
    fun mapsBatteryAndThermalEnums() {
        assertEquals("Charging", DeviceMetricsMath.mapBatteryStatus(BatteryManager.BATTERY_STATUS_CHARGING))
        assertEquals("Discharging", DeviceMetricsMath.mapBatteryStatus(BatteryManager.BATTERY_STATUS_DISCHARGING))
        assertEquals("AC adapter", DeviceMetricsMath.mapBatteryPlugged(BatteryManager.BATTERY_PLUGGED_AC))
        assertEquals("Battery", DeviceMetricsMath.mapBatteryPlugged(0))
        assertEquals("Good", DeviceMetricsMath.mapBatteryHealth(BatteryManager.BATTERY_HEALTH_GOOD))
        assertEquals("None (nominal)", DeviceMetricsMath.mapThermalStatus(PowerManager.THERMAL_STATUS_NONE))
        assertEquals("HDR10+", DeviceMetricsMath.mapHdrType(Display.HdrCapabilities.HDR_TYPE_HDR10_PLUS))
    }

    @Test
    fun escapesJsonControlCharacters() {
        assertEquals("a\\\"b\\\\c\\u0007", DeviceMetricsMath.escapeJson("a\"b\\c\u0007"))
        assertEquals("null", DeviceMetricsMath.jsonStr(null))
        assertEquals("\"ok\"", DeviceMetricsMath.jsonStr("ok"))
    }
}
