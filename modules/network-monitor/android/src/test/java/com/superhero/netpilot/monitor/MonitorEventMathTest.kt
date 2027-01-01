package com.superhero.netpilot.monitor

import org.junit.Assert.assertEquals
import org.junit.Test

class MonitorEventMathTest {
    @Test
    fun `appendBounded keeps newest entries up to maxSize`() {
        var list = emptyList<MonitorEventMath.MonitorEvent>()
        for (i in 1..5) {
            list =
                MonitorEventMath.appendBounded(
                    list,
                    MonitorEventMath.MonitorEvent(i.toLong(), "available", "wifi", true, false),
                    maxSize = 3,
                )
        }
        assertEquals(3, list.size)
        assertEquals(3L, list.first().timestampMs)
        assertEquals(5L, list.last().timestampMs)
    }

    @Test
    fun `classifyTransition prioritizes VPN combinations cleanly`() {
        assertEquals("vpn+wifi", MonitorEventMath.classifyTransition(true, false, false, true))
        assertEquals("vpn+cellular", MonitorEventMath.classifyTransition(false, true, false, true))
        assertEquals("wifi", MonitorEventMath.classifyTransition(true, false, false, false))
        assertEquals("cellular", MonitorEventMath.classifyTransition(false, true, false, false))
        assertEquals("ethernet", MonitorEventMath.classifyTransition(false, false, true, false))
        assertEquals("other", MonitorEventMath.classifyTransition(false, false, false, false))
    }
}
