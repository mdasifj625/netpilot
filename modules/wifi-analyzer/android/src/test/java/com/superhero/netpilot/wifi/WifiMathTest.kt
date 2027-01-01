package com.superhero.netpilot.wifi

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class WifiMathTest {
    @Test
    fun `calculateChannel resolves 2_4, 5, and 6 GHz channels`() {
        assertEquals(1, WifiMath.calculateChannel(2412))
        assertEquals(6, WifiMath.calculateChannel(2437))
        assertEquals(14, WifiMath.calculateChannel(2484))
        assertEquals(36, WifiMath.calculateChannel(5180))
        assertEquals(149, WifiMath.calculateChannel(5745))
        assertEquals(1, WifiMath.calculateChannel(5955))
        assertEquals(0, WifiMath.calculateChannel(900))
    }

    @Test
    fun `getBandLabel classifies bands accurately`() {
        assertEquals("2.4 GHz", WifiMath.getBandLabel(2437))
        assertEquals("5 GHz", WifiMath.getBandLabel(5180))
        assertEquals("6 GHz", WifiMath.getBandLabel(6115))
        assertEquals("Unknown", WifiMath.getBandLabel(0))
    }

    @Test
    fun `channelWidthCodeToMhz maps Android width codes`() {
        assertEquals(20, WifiMath.channelWidthCodeToMhz(0))
        assertEquals(40, WifiMath.channelWidthCodeToMhz(1))
        assertEquals(80, WifiMath.channelWidthCodeToMhz(2))
        assertEquals(160, WifiMath.channelWidthCodeToMhz(3))
        assertEquals(320, WifiMath.channelWidthCodeToMhz(5))
    }

    @Test
    fun `normalizeSsid strips quotes and hides unknown sentinel`() {
        assertEquals("HomeWifi", WifiMath.normalizeSsid("\"HomeWifi\""))
        assertNull(WifiMath.normalizeSsid("<unknown ssid>"))
        assertNull(WifiMath.normalizeSsid("   "))
        assertNull(WifiMath.normalizeSsid(null))
    }
}
