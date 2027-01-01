package com.superhero.netpilot.intent

object IntentCatalog {
    data class ShortcutDef(
        val id: String,
        val label: String,
        val category: String,
        val tier: String,
        val primaryAction: String,
        val fallbackActions: List<String>,
        val minApi: Int,
        val fallbackNote: String,
    )

    // Standard Android Settings actions only — never undocumented OEM activities as primary path.
    val SHORTCUTS: List<ShortcutDef> =
        listOf(
            ShortcutDef(
                id = "mobile_network",
                label = "Mobile network settings",
                category = "network",
                tier = "user_modifiable",
                primaryAction = "android.settings.NETWORK_OPERATOR_SETTINGS",
                fallbackActions = listOf("android.settings.DATA_ROAMING_SETTINGS", "android.settings.WIRELESS_SETTINGS"),
                minApi = 26,
                fallbackNote = "Open System Settings > Network & internet > SIMs if blocked by OEM.",
            ),
            ShortcutDef(
                id = "sim_settings",
                label = "SIM and carrier settings",
                category = "network",
                tier = "user_modifiable",
                primaryAction = "android.settings.DATA_ROAMING_SETTINGS",
                fallbackActions = listOf("android.settings.NETWORK_OPERATOR_SETTINGS", "android.settings.WIRELESS_SETTINGS"),
                minApi = 26,
                fallbackNote = "Carrier/SIM settings availability varies on single-SIM or eSIM devices.",
            ),
            ShortcutDef(
                id = "wifi_settings",
                label = "Wi-Fi settings",
                category = "network",
                tier = "user_modifiable",
                primaryAction = "android.settings.WIFI_SETTINGS",
                fallbackActions = listOf("android.settings.WIRELESS_SETTINGS"),
                minApi = 26,
                fallbackNote = "Open System Settings > Network & internet > Internet.",
            ),
            ShortcutDef(
                id = "internet_panel",
                label = "Internet connectivity panel",
                category = "network",
                tier = "user_modifiable",
                primaryAction = "android.settings.panel.action.INTERNET_CONNECTIVITY",
                fallbackActions = listOf("android.settings.WIFI_SETTINGS", "android.settings.WIRELESS_SETTINGS"),
                minApi = 29,
                fallbackNote = "Floating internet panel requires Android 10 (API 29) or newer.",
            ),
            ShortcutDef(
                id = "location_settings",
                label = "Location settings",
                category = "system",
                tier = "user_modifiable",
                primaryAction = "android.settings.LOCATION_SOURCE_SETTINGS",
                fallbackActions = listOf("android.settings.SETTINGS"),
                minApi = 26,
                fallbackNote = "Required by Android for Wi-Fi scan and cell tower readouts.",
            ),
            ShortcutDef(
                id = "developer_options",
                label = "Developer options",
                category = "system",
                tier = "user_modifiable",
                primaryAction = "android.settings.APPLICATION_DEVELOPMENT_SETTINGS",
                fallbackActions = listOf("android.settings.SETTINGS"),
                minApi = 26,
                fallbackNote = "Unlock Developer options by tapping Build number 7 times in About phone.",
            ),
            ShortcutDef(
                id = "app_info",
                label = "NetPilot app info",
                category = "system",
                tier = "settings_view",
                primaryAction = "android.settings.APPLICATION_DETAILS_SETTINGS",
                fallbackActions = listOf("android.settings.MANAGE_APPLICATIONS_SETTINGS"),
                minApi = 26,
                fallbackNote = "Review permissions, notifications, storage, and background battery controls.",
            ),
            ShortcutDef(
                id = "usage_access",
                label = "Usage access settings",
                category = "power",
                tier = "user_modifiable",
                primaryAction = "android.settings.USAGE_ACCESS_SETTINGS",
                fallbackActions = listOf("android.settings.SETTINGS"),
                minApi = 26,
                fallbackNote = "Some OEMs hide or restrict the Usage access settings screen.",
            ),
            ShortcutDef(
                id = "battery_optimization",
                label = "Battery optimization",
                category = "power",
                tier = "user_modifiable",
                primaryAction = "android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS",
                fallbackActions = listOf("android.settings.APPLICATION_DETAILS_SETTINGS"),
                minApi = 26,
                fallbackNote = "Adjust background limits manually if you enable opt-in monitoring.",
            ),
        )

    data class ComponentTarget(
        val packageName: String,
        val className: String,
    )

    // Best-effort exported Activity candidates for common diagnostic dial codes.
    // Always validated via PackageManager.resolveActivity() and catches SecurityException.
    val DIAGNOSTIC_CODE_TARGETS: Map<String, List<ComponentTarget>> =
        mapOf(
            "*#*#4636#*#*" to
                listOf(
                    ComponentTarget("com.android.phone", "com.android.phone.settings.RadioInfo"),
                    ComponentTarget("com.android.settings", "com.android.settings.Settings\$TestingSettingsActivity"),
                ),
            "*#*#426#*#*" to
                listOf(
                    ComponentTarget("com.google.android.gms", "com.google.android.gms.gcm.GcmDiagnostics"),
                ),
            "*#0*#" to
                listOf(
                    ComponentTarget("com.sec.android.app.hwmoduletest", "com.sec.android.app.hwmoduletest.HwModuleTest"),
                ),
            "*#*#6484#*#*" to
                listOf(
                    ComponentTarget("com.miui.cit", "com.miui.cit.CitLauncherActivity"),
                    ComponentTarget("com.longcheertel.cit", "com.longcheertel.cit.CitActivity"),
                ),
            "*#*#3646633#*#*" to
                listOf(
                    ComponentTarget("com.mediatek.engineermode", "com.mediatek.engineermode.EngineerMode"),
                ),
            "*#*#2846579#*#*" to
                listOf(
                    ComponentTarget("com.huawei.android.projectmenu", "com.huawei.android.projectmenu.ProjectMenuActivity"),
                ),
        )

    fun candidateComponentsForCode(code: String): List<ComponentTarget> = DIAGNOSTIC_CODE_TARGETS[code.trim()] ?: emptyList()

    fun findById(id: String): ShortcutDef? = SHORTCUTS.firstOrNull { it.id == id }

    fun candidateActions(def: ShortcutDef): List<String> = listOf(def.primaryAction) + def.fallbackActions

    fun escapeJson(value: String): String =
        buildString(value.length + 8) {
            for (ch in value) {
                when (ch) {
                    '\\' -> append("\\\\")
                    '"' -> append("\\\"")
                    '\n' -> append("\\n")
                    '\r' -> append("\\r")
                    '\t' -> append("\\t")
                    else -> append(ch)
                }
            }
        }

    fun toMatrixJson(resolver: (ShortcutDef) -> Boolean): String =
        SHORTCUTS.joinToString(prefix = "[", postfix = "]") { def ->
            val supported = resolver(def)
            """{"id":"${escapeJson(
                def.id,
            )}","label":"${escapeJson(
                def.label,
            )}","category":"${escapeJson(
                def.category,
            )}","tier":"${escapeJson(
                def.tier,
            )}","action":"${escapeJson(def.primaryAction)}","supported":$supported,"fallbackNote":"${escapeJson(def.fallbackNote)}"}"""
        }
}
