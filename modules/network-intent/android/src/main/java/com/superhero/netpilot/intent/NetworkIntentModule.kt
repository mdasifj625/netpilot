package com.superhero.netpilot.intent

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NetworkIntentModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    override fun definition() =
        ModuleDefinition {
            Name("NetworkIntent")

            Function("launchRadioInfo") {
                return@Function tryLaunchRadioInfo()
            }

            Function("launchRadioInfoStatus") {
                return@Function tryLaunchRadioInfoStatus()
            }

            Function("launchMobileNetworkSettings") {
                return@Function tryLaunchMobileNetworkSettings()
            }

            Function("copyToClipboard") { text: String ->
                return@Function copyText(text)
            }
        }

    private fun copyText(text: String): Boolean =
        try {
            val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("NetPilot", text))
            true
        } catch (_: Exception) {
            false
        }

    private fun tryLaunchRadioInfo(): Boolean = tryLaunchRadioInfoStatus() == "opened"

    private fun tryLaunchRadioInfoStatus(): String {
        val isSamsung = Build.MANUFACTURER.equals("samsung", ignoreCase = true)
        val intents = mutableListOf<Pair<String, Intent>>()

        val samsungIntents =
            listOf(
                "Samsung Hidden Network Settings" to
                    Intent().apply {
                        setClassName(
                            "com.samsung.android.app.telephonyui",
                            "com.samsung.android.app.telephonyui.hiddennetworksetting.MainActivity",
                        )
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "Samsung Band Selection" to
                    Intent().apply {
                        setClassName("com.samsung.android.app.telephonyui", "com.samsung.android.app.telephonyui.BandSelection")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
            )

        val standardIntents =
            listOf(
                "Android 11+ RadioInfo (com.android.phone)" to
                    Intent(Intent.ACTION_MAIN).apply {
                        setClassName("com.android.phone", "com.android.phone.settings.RadioInfo")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "Standard TestingSettings" to
                    Intent().apply {
                        setClassName("com.android.settings", "com.android.settings.TestingSettings")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "TestingSettingsActivity Alias" to
                    Intent().apply {
                        setClassName("com.android.settings", "com.android.settings.Settings\$TestingSettingsActivity")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "RadioInfo Direct (com.android.settings)" to
                    Intent(Intent.ACTION_MAIN).apply {
                        setClassName("com.android.settings", "com.android.settings.RadioInfo")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "Oppo EngineMode" to
                    Intent().apply {
                        setClassName("com.oplus.engineermode", "com.oplus.engineermode.EngineMode")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "Android EngineeringMode" to
                    Intent().apply {
                        setClassName("com.android.engineeringmode", "com.android.engineeringmode.EngineeringMode")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "MTK CellConnEM" to
                    Intent().apply {
                        setClassName("com.mediatek.engineermode", "com.mediatek.engineermode.CellConnEM.CellConnEM")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
                "MTK EngineerMode" to
                    Intent().apply {
                        setClassName("com.mediatek.engineermode", "com.mediatek.engineermode.EngineerMode")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    },
            )

        if (isSamsung) {
            intents.addAll(samsungIntents)
            intents.addAll(standardIntents)
        } else {
            intents.addAll(standardIntents)
            intents.addAll(samsungIntents)
        }

        for ((name, intent) in intents) {
            try {
                context.startActivity(intent)
                Log.d("NetPilotIntent", "Launched: $name")
                return "opened"
            } catch (e: Exception) {
                Log.w("NetPilotIntent", "Failed $name: ${e.message}")
            }
        }

        try {
            val encodedCode = Uri.encode("*#*#4636#*#*")
            val dialIntent =
                Intent(Intent.ACTION_DIAL, Uri.parse("tel:$encodedCode")).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            context.startActivity(dialIntent)
            return "dialer_fallback"
        } catch (e: Exception) {
            Log.e("NetPilotIntent", "Dialer fallback failed: ${e.message}")
        }

        return "failed"
    }

    private fun tryLaunchMobileNetworkSettings(): Boolean {
        val actions =
            listOf(
                Settings.ACTION_NETWORK_OPERATOR_SETTINGS,
                Settings.ACTION_DATA_ROAMING_SETTINGS,
                Settings.ACTION_WIRELESS_SETTINGS,
                Settings.ACTION_SETTINGS,
            )
        for (action in actions) {
            try {
                val intent = Intent(action).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                context.startActivity(intent)
                return true
            } catch (_: Exception) {
                // Try next fallback action
            }
        }
        return false
    }
}
