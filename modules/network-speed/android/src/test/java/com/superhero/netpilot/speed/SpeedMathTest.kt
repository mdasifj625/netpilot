package com.superhero.netpilot.speed

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SpeedMathTest {
    @Test
    fun `calculateSpeedMbps computes throughput accurately`() {
        // 1,000,000 bytes in 1,000 ms = 8 Mbps
        assertEquals(8.0, SpeedMath.calculateSpeedMbps(1_000_000L, 1_000L), 0.001)
        assertEquals(0.0, SpeedMath.calculateSpeedMbps(0L, 1_000L), 0.001)
        assertEquals(0.0, SpeedMath.calculateSpeedMbps(1_000L, 0L), 0.001)
    }

    @Test
    fun `isCloudflareHost matches Cloudflare domains only`() {
        assertTrue(SpeedMath.isCloudflareHost("speed.cloudflare.com"))
        assertTrue(SpeedMath.isCloudflareHost("edge.speed.cloudflare.com"))
        assertFalse(SpeedMath.isCloudflareHost("example.com"))
        assertFalse(SpeedMath.isCloudflareHost("notcloudflare.com"))
    }

    @Test
    fun `isWithinBudget enforces duration and payload safety caps`() {
        assertTrue(SpeedMath.isWithinBudget(4_000L, 10_000_000L))
        assertFalse(SpeedMath.isWithinBudget(8_000L, 10_000_000L))
        assertFalse(SpeedMath.isWithinBudget(4_000L, SpeedMath.MAX_PHASE_BYTES))
    }

    @Test
    fun `computeJitterMs handles multi-sample variance`() {
        assertEquals(4.0, SpeedMath.computeJitterMs(listOf(20.0, 24.0, 20.0)), 0.001)
        assertEquals(0.0, SpeedMath.computeJitterMs(emptyList()), 0.001)
    }
}
