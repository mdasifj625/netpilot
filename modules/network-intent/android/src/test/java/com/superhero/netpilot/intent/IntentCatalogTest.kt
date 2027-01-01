package com.superhero.netpilot.intent

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class IntentCatalogTest {
    @Test
    fun allStandardShortcutsUseAndroidSettingsActions() {
        assertTrue(IntentCatalog.SHORTCUTS.isNotEmpty())
        for (shortcut in IntentCatalog.SHORTCUTS) {
            assertTrue(
                "Expected android.settings.* primary action for ${shortcut.id}",
                shortcut.primaryAction.startsWith("android.settings."),
            )
            assertFalse(shortcut.label.isBlank())
            assertFalse(shortcut.fallbackNote.isBlank())
        }
    }

    @Test
    fun unknownShortcutIdReturnsNull() {
        assertNull(IntentCatalog.findById("arbitrary_shell_exec"))
        assertNotNull(IntentCatalog.findById("mobile_network"))
    }

    @Test
    fun matrixJsonReflectsResolverResultsAndEscapesStrings() {
        val json = IntentCatalog.toMatrixJson { it.id == "wifi_settings" }
        assertTrue(json.startsWith("["))
        assertTrue(json.endsWith("]"))
        assertTrue(json.contains("\"id\":\"wifi_settings\""))
        assertTrue(json.contains("\"supported\":true"))
        assertTrue(json.contains("\"supported\":false"))
        assertEquals("a\\\"b\\\\c", IntentCatalog.escapeJson("a\"b\\c"))
    }

    @Test
    fun diagnosticCodeTargetsResolveKnownCodesSafely() {
        val radioTargets = IntentCatalog.candidateComponentsForCode("*#*#4636#*#*")
        assertTrue(radioTargets.isNotEmpty())
        assertEquals("com.android.phone", radioTargets.first().packageName)
        assertTrue(IntentCatalog.candidateComponentsForCode(" *#*#426#*#* ").isNotEmpty())
        assertTrue(IntentCatalog.candidateComponentsForCode("*#06#").isEmpty())
    }
}
