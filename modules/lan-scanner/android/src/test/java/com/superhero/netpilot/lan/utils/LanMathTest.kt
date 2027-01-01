package com.superhero.netpilot.lan.utils

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class LanMathTest {
    @Test
    fun `isValidIpv4 and isValidHost validate inputs strictly`() {
        assertTrue(LanMath.isValidIpv4("192.168.1.1"))
        assertFalse(LanMath.isValidIpv4("999.1.1.1"))
        assertFalse(LanMath.isValidIpv4("192.168.1.1; rm -rf /"))

        assertTrue(LanMath.isValidHost("cloudflare.com"))
        assertTrue(LanMath.isValidHost("1.1.1.1"))
        assertFalse(LanMath.isValidHost("host && whoami"))
    }

    @Test
    fun `parsePingRttMs parses ICMP output`() {
        val sample = "64 bytes from 1.1.1.1: icmp_seq=1 ttl=57 time=14.6 ms"
        assertEquals(14.6, LanMath.parsePingRttMs(sample) ?: -1.0, 0.001)
        assertNull(LanMath.parsePingRttMs("100% packet loss"))
    }

    @Test
    fun `ipv4 conversion round-trips accurately`() {
        val ip = "192.168.1.42"
        val asInt = LanMath.ipv4ToInt(ip)
        assertEquals(ip, asInt?.let { LanMath.intToIpv4(it) })
        assertNull(LanMath.ipv4ToInt("1.2.3"))
    }

    @Test
    fun `computeJitterMs and computeLossPercent calculate accurately`() {
        assertEquals(5.0, LanMath.computeJitterMs(listOf(10.0, 15.0, 10.0)), 0.001)
        assertEquals(0.0, LanMath.computeJitterMs(listOf(10.0)), 0.001)
        assertEquals(25.0, LanMath.computeLossPercent(4, 3), 0.001)
        assertEquals(100.0, LanMath.computeLossPercent(0, 0), 0.001)
    }

    @Test
    fun `sanitizeMacHex normalizes valid MAC addresses`() {
        assertEquals("AABBCCDDEEFF", LanMath.sanitizeMacHex("aa:bb:cc:dd:ee:ff"))
        assertEquals("AABBCCDDEEFF", LanMath.sanitizeMacHex("AA-BB-CC-DD-EE-FF"))
        assertNull(LanMath.sanitizeMacHex("aa:bb:cc"))
    }
}
