package com.superhero.netpilot.cellular.utils

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CellularMathTest {
    @Test
    fun `cleanInt and cleanLong strip Android UNAVAILABLE sentinels`() {
        assertNull(CellularMath.cleanInt(Int.MAX_VALUE))
        assertNull(CellularMath.cleanInt(Int.MIN_VALUE))
        assertEquals(-96, CellularMath.cleanInt(-96))

        assertNull(CellularMath.cleanLong(Long.MAX_VALUE))
        assertNull(CellularMath.cleanLong(Long.MIN_VALUE))
        assertEquals(123456789L, CellularMath.cleanLong(123456789L))
    }

    @Test
    fun `shouldApplyFallback prevents LTE and NR cross-contamination`() {
        assertTrue(CellularMath.shouldApplyFallback("LTE", "LTE"))
        assertFalse(CellularMath.shouldApplyFallback("LTE", "NR"))
        assertTrue(CellularMath.shouldApplyFallback("NR", "NR"))
        assertFalse(CellularMath.shouldApplyFallback("NR", "LTE"))
        assertTrue(CellularMath.shouldApplyFallback("UNKNOWN", "LTE"))
        assertTrue(CellularMath.shouldApplyFallback(null, "NR"))
    }

    @Test
    fun `normalizePlmn strips leading zeros and handles raw PLMN`() {
        assertEquals("405-872", CellularMath.normalizePlmn("405", "872"))
        assertEquals("310-41", CellularMath.normalizePlmn("310", "041"))
        assertEquals("404-10", CellularMath.normalizeRawPlmn("40410"))
        assertNull(CellularMath.normalizeRawPlmn("404"))
        assertNull(CellularMath.normalizePlmn("abc", "12"))
    }

    @Test
    fun `band lookups resolve common LTE and NR bands`() {
        assertEquals(3, CellularMath.getLteBand(1500))
        assertEquals(40, CellularMath.getLteBand(39150))
        assertNull(CellularMath.getLteBand(99999))

        assertEquals(78, CellularMath.getNrBand(630000))
        assertEquals(28, CellularMath.getNrBand(155000))
        assertNull(CellularMath.getNrBand(100))
    }

    @Test
    fun `computeIsStale detects missing and aged cell timestamps`() {
        val now = 1_000_000L
        assertTrue(CellularMath.computeIsStale(null, now))
        assertTrue(CellularMath.computeIsStale(0L, now))
        assertFalse(CellularMath.computeIsStale(now - 5_000L, now))
        assertTrue(CellularMath.computeIsStale(now - 65_000L, now))
    }

    @Test
    fun `networkTypeToLabel and dataStateToLabel map Android constants`() {
        assertEquals("5G", CellularMath.networkTypeToLabel(20))
        assertEquals("LTE", CellularMath.networkTypeToLabel(13))
        assertEquals("3G", CellularMath.networkTypeToLabel(15))
        assertEquals("2G", CellularMath.networkTypeToLabel(2))
        assertEquals("Unknown", CellularMath.networkTypeToLabel(999))

        assertEquals("Connected", CellularMath.dataStateToLabel(2))
        assertEquals("Connecting", CellularMath.dataStateToLabel(1))
        assertEquals("Disconnected", CellularMath.dataStateToLabel(0))
        assertEquals("Suspended", CellularMath.dataStateToLabel(3))
        assertEquals("Unknown", CellularMath.dataStateToLabel(-1))
    }
}
