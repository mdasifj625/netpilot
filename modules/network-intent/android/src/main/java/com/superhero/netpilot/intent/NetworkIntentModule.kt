package com.superhero.netpilot.intent

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = NetworkIntentModule.NAME)
class NetworkIntentModule(
    reactContext: ReactApplicationContext,
) : NativeNetworkIntentSpec(reactContext) {
    companion object {
        const val NAME = "NetPilotNetworkIntent"
        private const val TAG = "NetPilotIntent"
    }

    override fun getName(): String = NAME

    override fun getCapabilityMatrixJson(): String =
        IntentCatalog.toMatrixJson { def ->
            if (Build.VERSION.SDK_INT < def.minApi) {
                false
            } else {
                IntentCatalog.candidateActions(def).any { canResolveAction(def.id, it) }
            }
        }

    override fun launchShortcut(shortcutId: String): String {
        val def = IntentCatalog.findById(shortcutId) ?: return "invalid_id"
        if (Build.VERSION.SDK_INT < def.minApi) {
            return "unsupported"
        }

        for (action in IntentCatalog.candidateActions(def)) {
            val intent = buildIntent(def.id, action)
            if (tryResolveAndLaunch(intent, "${def.id}:$action")) {
                return "opened"
            }
        }
        return "unsupported"
    }

    override fun launchMobileNetworkSettings(): Boolean = launchShortcut("mobile_network") == "opened"

    // Best-effort optional shortcut: always validates via resolveActivity() before launching.
    override fun launchRadioInfoStatus(): String = launchDiagnosticCode("*#*#4636#*#*")

    // Best-effort direct launch for well-known diagnostic dial codes:
    // tries known Activity components via resolveActivity(), then falls back to ACTION_DIAL prefill.
    override fun launchDiagnosticCode(code: String): String {
        val cleanCode = code.trim()
        if (cleanCode.isEmpty()) return "failed"

        val targets = IntentCatalog.candidateComponentsForCode(cleanCode)
        for (target in targets) {
            val intent =
                Intent().apply {
                    component = ComponentName(target.packageName, target.className)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            if (tryResolveAndLaunch(intent, "diag:$cleanCode:${target.className}")) {
                return "opened"
            }
        }

        val dialIntent =
            Intent(Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(cleanCode)}")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        return if (tryResolveAndLaunch(dialIntent, "diag_dialer:$cleanCode")) {
            "dialer_fallback"
        } else {
            "failed"
        }
    }

    override fun copyToClipboard(text: String): Boolean =
        try {
            val clipboard = reactApplicationContext.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("NetPilot", text))
            true
        } catch (e: Exception) {
            Log.w(TAG, "Clipboard write failed: ${e.javaClass.simpleName}")
            false
        }

    private fun buildIntent(
        shortcutId: String,
        action: String,
    ): Intent {
        val intent = Intent(action).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
        if (shortcutId == "app_info" && action == "android.settings.APPLICATION_DETAILS_SETTINGS") {
            intent.data = Uri.fromParts("package", reactApplicationContext.packageName, null)
        }
        return intent
    }

    private fun canResolveAction(
        shortcutId: String,
        action: String,
    ): Boolean =
        try {
            val intent = buildIntent(shortcutId, action)
            intent.resolveActivity(reactApplicationContext.packageManager) != null
        } catch (_: Exception) {
            false
        }

    private fun tryResolveAndLaunch(
        intent: Intent,
        label: String,
    ): Boolean {
        return try {
            if (intent.resolveActivity(reactApplicationContext.packageManager) == null) {
                Log.d(TAG, "No activity resolved for $label")
                return false
            }
            reactApplicationContext.startActivity(intent)
            true
        } catch (e: SecurityException) {
            Log.w(TAG, "SecurityException launching $label")
            false
        } catch (e: Exception) {
            Log.w(TAG, "Failed launching $label: ${e.javaClass.simpleName}")
            false
        }
    }
}
