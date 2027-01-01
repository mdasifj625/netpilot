package com.superhero.netpilot.device

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.MediaDrm
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.os.StatFs
import android.os.SystemClock
import android.util.DisplayMetrics
import android.view.Display
import android.view.WindowManager
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import java.io.File
import java.util.Locale
import java.util.UUID

@ReactModule(name = DeviceDiagnosticsModule.NAME)
class DeviceDiagnosticsModule(
    reactContext: ReactApplicationContext,
) : NativeDeviceDiagnosticsSpec(reactContext) {
    companion object {
        const val NAME = "NetPilotDeviceDiagnostics"
        private val WIDEVINE_UUID = UUID(-0x121074568629b532L, -0x5c37d8232ae2de13L)
        private val SU_CANDIDATE_PATHS =
            listOf(
                "/system/bin/su",
                "/system/xbin/su",
                "/sbin/su",
                "/su/bin/su",
                "/vendor/bin/su",
            )
    }

    override fun getName(): String = NAME

    override fun getDeviceSnapshotJson(): String {
        val now = System.currentTimeMillis()
        val ctx = reactApplicationContext
        val memInfo = readMemoryInfo(ctx)
        val storage = readStorageInfo()
        val display = readDisplayInfo(ctx)
        val cpuFreqs = readCpuFrequencies()
        val cameras = readCameras(ctx)
        val features = readHardwareFeatures(ctx)
        val thermal = readThermalStatus(ctx)
        val widevine = readWidevineLevel()
        val socMfg =
            if (Build.VERSION.SDK_INT >=
                Build.VERSION_CODES.S
            ) {
                Build.SOC_MANUFACTURER.takeIf { it.isNotBlank() && it != Build.UNKNOWN }
            } else {
                null
            }
        val socModel =
            if (Build.VERSION.SDK_INT >=
                Build.VERSION_CODES.S
            ) {
                Build.SOC_MODEL.takeIf { it.isNotBlank() && it != Build.UNKNOWN }
            } else {
                null
            }
        val baseband = Build.getRadioVersion()?.takeIf { it.isNotBlank() }
        val kernel = System.getProperty("os.version")?.takeIf { it.isNotBlank() }
        val cpuArch = System.getProperty("os.arch")?.takeIf { it.isNotBlank() }
        val rootDetected = SU_CANDIDATE_PATHS.any { path -> runCatching { File(path).exists() }.getOrDefault(false) }

        val abisJson = Build.SUPPORTED_ABIS.joinToString(prefix = "[", postfix = "]") { DeviceMetricsMath.jsonStr(it) }
        val cpuFreqsJson =
            cpuFreqs.joinToString(prefix = "[", postfix = "]") { (core, cur, max) ->
                """{"core":$core,"currentKhz":${cur ?: "null"},"maxKhz":${max ?: "null"}}"""
            }
        val ratesJson = display.supportedRates.joinToString(prefix = "[", postfix = "]") { String.format(Locale.US, "%.1f", it) }
        val hdrJson = display.hdrTypes.joinToString(prefix = "[", postfix = "]") { DeviceMetricsMath.jsonStr(it) }
        val camsJson =
            cameras.joinToString(prefix = "[", postfix = "]") { cam ->
                val focals = cam.focalLengths.joinToString(prefix = "[", postfix = "]") { String.format(Locale.US, "%.2f", it) }
                """{"id":${DeviceMetricsMath.jsonStr(
                    cam.id,
                )},"facing":${DeviceMetricsMath.jsonStr(
                    cam.facing,
                )},"hardwareLevel":${DeviceMetricsMath.jsonStr(cam.hardwareLevel)},"focalLengthsMm":$focals}"""
            }
        val featuresJson = features.joinToString(prefix = "[", postfix = "]") { DeviceMetricsMath.jsonStr(it) }

        return buildString(1024) {
            append("{")
            append("\"timestamp\":$now,")
            append("\"manufacturer\":${DeviceMetricsMath.jsonStr(Build.MANUFACTURER)},")
            append("\"brand\":${DeviceMetricsMath.jsonStr(Build.BRAND)},")
            append("\"model\":${DeviceMetricsMath.jsonStr(Build.MODEL)},")
            append("\"device\":${DeviceMetricsMath.jsonStr(Build.DEVICE)},")
            append("\"product\":${DeviceMetricsMath.jsonStr(Build.PRODUCT)},")
            append("\"hardware\":${DeviceMetricsMath.jsonStr(Build.HARDWARE)},")
            append("\"board\":${DeviceMetricsMath.jsonStr(Build.BOARD)},")
            append("\"socManufacturer\":${DeviceMetricsMath.jsonStr(socMfg)},")
            append("\"socModel\":${DeviceMetricsMath.jsonStr(socModel)},")
            append("\"androidVersion\":${DeviceMetricsMath.jsonStr(Build.VERSION.RELEASE)},")
            append("\"apiLevel\":${Build.VERSION.SDK_INT},")
            append("\"securityPatch\":${DeviceMetricsMath.jsonStr(Build.VERSION.SECURITY_PATCH)},")
            append("\"buildId\":${DeviceMetricsMath.jsonStr(Build.ID)},")
            append("\"buildDisplay\":${DeviceMetricsMath.jsonStr(Build.DISPLAY)},")
            append("\"buildType\":${DeviceMetricsMath.jsonStr(Build.TYPE)},")
            append("\"buildTags\":${DeviceMetricsMath.jsonStr(Build.TAGS)},")
            append("\"buildTimeMs\":${Build.TIME.takeIf { it > 0L } ?: "null"},")
            append("\"uptimeMs\":${SystemClock.elapsedRealtime().takeIf { it >= 0L } ?: "null"},")
            append("\"fingerprint\":${DeviceMetricsMath.jsonStr(Build.FINGERPRINT)},")
            append("\"bootloader\":${DeviceMetricsMath.jsonStr(Build.BOOTLOADER)},")
            append("\"baseband\":${DeviceMetricsMath.jsonStr(baseband)},")
            append("\"kernelVersion\":${DeviceMetricsMath.jsonStr(kernel)},")
            append("\"cpuArch\":${DeviceMetricsMath.jsonStr(cpuArch)},")
            append("\"cpuCores\":${Runtime.getRuntime().availableProcessors()},")
            append("\"supportedAbis\":$abisJson,")
            append("\"cpuFrequencies\":$cpuFreqsJson,")
            append("\"totalRamBytes\":${memInfo?.totalMem ?: "null"},")
            append("\"availRamBytes\":${memInfo?.availMem ?: "null"},")
            append("\"lowMemory\":${memInfo?.lowMemory ?: "null"},")
            append("\"ramThresholdBytes\":${memInfo?.threshold ?: "null"},")
            append("\"storageTotalBytes\":${storage?.first ?: "null"},")
            append("\"storageAvailBytes\":${storage?.second ?: "null"},")
            append("\"displayWidthPx\":${display.widthPx},")
            append("\"displayHeightPx\":${display.heightPx},")
            append("\"displayDensityDpi\":${display.densityDpi},")
            append("\"displayDensity\":${String.format(Locale.US, "%.2f", display.density)},")
            append("\"refreshRateHz\":${String.format(Locale.US, "%.1f", display.refreshRate)},")
            append("\"supportedRefreshRatesHz\":$ratesJson,")
            append("\"hdrTypes\":$hdrJson,")
            append("\"cameras\":$camsJson,")
            append("\"hardwareFeatures\":$featuresJson,")
            append("\"thermalStatus\":${DeviceMetricsMath.jsonStr(thermal)},")
            append("\"widevineLevel\":${DeviceMetricsMath.jsonStr(widevine)},")
            append("\"rootBinaryDetected\":$rootDetected")
            append("}")
        }
    }

    override fun getBatterySnapshotJson(): String {
        val now = System.currentTimeMillis()
        val ctx = reactApplicationContext
        val intent = runCatching { ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)) }.getOrNull()
        val bm = runCatching { ctx.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager }.getOrNull()
        val pm = runCatching { ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager }.getOrNull()

        val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)?.takeIf { it >= 0 }
        val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1)?.takeIf { it > 0 }
        val levelPct = if (level != null && scale != null) ((level * 100.0) / scale).toInt() else null
        val status = DeviceMetricsMath.mapBatteryStatus(intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1)
        val plugged = DeviceMetricsMath.mapBatteryPlugged(intent?.getIntExtra(BatteryManager.EXTRA_PLUGGED, -1) ?: -1)
        val health = DeviceMetricsMath.mapBatteryHealth(intent?.getIntExtra(BatteryManager.EXTRA_HEALTH, -1) ?: -1)
        val technology = intent?.getStringExtra(BatteryManager.EXTRA_TECHNOLOGY)?.takeIf { it.isNotBlank() }
        val voltageMv = intent?.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1)?.takeIf { it > 0 }
        val tempTenthC = intent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Int.MIN_VALUE)?.takeIf { it != Int.MIN_VALUE }
        val tempC = tempTenthC?.let { it / 10.0 }
        val present =
            if (intent?.hasExtra(BatteryManager.EXTRA_PRESENT) ==
                true
            ) {
                intent.getBooleanExtra(BatteryManager.EXTRA_PRESENT, false)
            } else {
                null
            }
        val cycleCount =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && intent != null) {
                intent.getIntExtra(BatteryManager.EXTRA_CYCLE_COUNT, -1).takeIf { it >= 0 }
            } else {
                null
            }
        val manufacturingDateMs =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && intent != null) {
                intent.getLongExtra("android.os.extra.MANUFACTURING_DATE", -1L).takeIf { it > 0L }?.let { it * 1000L }
            } else {
                null
            }
        val firstUsageDateMs =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && intent != null) {
                intent.getLongExtra("android.os.extra.FIRST_USAGE_DATE", -1L).takeIf { it > 0L }?.let { it * 1000L }
            } else {
                null
            }

        val currentNowUa = bm?.let { DeviceMetricsMath.cleanBatteryInt(it.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW)) }
        val currentAvgUa = bm?.let { DeviceMetricsMath.cleanBatteryInt(it.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_AVERAGE)) }
        val chargeCounterUah =
            bm?.let { DeviceMetricsMath.cleanBatteryInt(it.getIntProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER)) }?.takeIf {
                it >
                    0
            }
        val energyCounterNwh =
            bm?.let {
                DeviceMetricsMath.cleanBatteryLong(
                    it.getLongProperty(BatteryManager.BATTERY_PROPERTY_ENERGY_COUNTER),
                )
            }
        val powerSave = pm?.isPowerSaveMode

        return buildString(512) {
            append("{")
            append("\"timestamp\":$now,")
            append("\"levelPct\":${levelPct ?: "null"},")
            append("\"scale\":${scale ?: "null"},")
            append("\"status\":${DeviceMetricsMath.jsonStr(status)},")
            append("\"plugged\":${DeviceMetricsMath.jsonStr(plugged)},")
            append("\"health\":${DeviceMetricsMath.jsonStr(health)},")
            append("\"technology\":${DeviceMetricsMath.jsonStr(technology)},")
            append("\"voltageMv\":${voltageMv ?: "null"},")
            append("\"temperatureC\":${tempC?.let { String.format(Locale.US, "%.1f", it) } ?: "null"},")
            append("\"currentNowUa\":${currentNowUa ?: "null"},")
            append("\"currentAvgUa\":${currentAvgUa ?: "null"},")
            append("\"chargeCounterUah\":${chargeCounterUah ?: "null"},")
            append("\"energyCounterNwh\":${energyCounterNwh ?: "null"},")
            append("\"cycleCount\":${cycleCount ?: "null"},")
            append("\"manufacturingDateMs\":${manufacturingDateMs ?: "null"},")
            append("\"firstUsageDateMs\":${firstUsageDateMs ?: "null"},")
            append("\"powerSaveMode\":${powerSave ?: "null"},")
            append("\"present\":${present ?: "null"}")
            append("}")
        }
    }

    private fun readMemoryInfo(ctx: Context): ActivityManager.MemoryInfo? =
        runCatching {
            val am = ctx.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
        }.getOrNull()

    private fun readStorageInfo(): Pair<Long, Long>? =
        runCatching {
            val stat = StatFs(Environment.getDataDirectory().path)
            stat.totalBytes to stat.availableBytes
        }.getOrNull()

    private data class DisplayInfo(
        val widthPx: Int,
        val heightPx: Int,
        val densityDpi: Int,
        val density: Float,
        val refreshRate: Float,
        val supportedRates: List<Float>,
        val hdrTypes: List<String>,
    )

    @Suppress("DEPRECATION")
    private fun readDisplayInfo(ctx: Context): DisplayInfo =
        runCatching {
            val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as WindowManager
            val metrics = DisplayMetrics()
            val display: Display? =
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    ctx.display ?: wm.defaultDisplay
                } else {
                    wm.defaultDisplay
                }
            display?.getRealMetrics(metrics)
            val refreshRate = display?.refreshRate ?: 0f
            val supportedRates =
                display
                    ?.supportedModes
                    ?.map { it.refreshRate }
                    ?.distinct()
                    ?.sorted() ?: emptyList()
            val hdrTypes =
                display
                    ?.hdrCapabilities
                    ?.supportedHdrTypes
                    ?.map { DeviceMetricsMath.mapHdrType(it) }
                    ?.distinct()
                    ?: emptyList()
            DisplayInfo(
                widthPx = metrics.widthPixels,
                heightPx = metrics.heightPixels,
                densityDpi = metrics.densityDpi,
                density = metrics.density,
                refreshRate = refreshRate,
                supportedRates = supportedRates,
                hdrTypes = hdrTypes,
            )
        }.getOrElse {
            val dm = ctx.resources.displayMetrics
            DisplayInfo(dm.widthPixels, dm.heightPixels, dm.densityDpi, dm.density, 0f, emptyList(), emptyList())
        }

    private fun readCpuFrequencies(): List<Triple<Int, Long?, Long?>> {
        val count = Runtime.getRuntime().availableProcessors().coerceAtMost(16)
        return (0 until count).map { core ->
            val cur = readSysLong("/sys/devices/system/cpu/cpu$core/cpufreq/scaling_cur_freq")
            val max = readSysLong("/sys/devices/system/cpu/cpu$core/cpufreq/cpuinfo_max_freq")
            Triple(core, cur, max)
        }
    }

    private fun readSysLong(path: String): Long? =
        runCatching {
            val file = File(path)
            if (file.exists() && file.canRead()) {
                file.readText().trim().toLongOrNull()
            } else {
                null
            }
        }.getOrNull()

    private data class CameraSummary(
        val id: String,
        val facing: String,
        val hardwareLevel: String,
        val focalLengths: List<Float>,
    )

    private fun readCameras(ctx: Context): List<CameraSummary> =
        runCatching {
            val cm = ctx.getSystemService(Context.CAMERA_SERVICE) as CameraManager
            cm.cameraIdList.mapNotNull { id ->
                runCatching {
                    val chars = cm.getCameraCharacteristics(id)
                    val facing =
                        when (chars.get(CameraCharacteristics.LENS_FACING)) {
                            CameraCharacteristics.LENS_FACING_BACK -> "Rear"
                            CameraCharacteristics.LENS_FACING_FRONT -> "Front"
                            CameraCharacteristics.LENS_FACING_EXTERNAL -> "External"
                            else -> "Unknown"
                        }
                    val level =
                        when (chars.get(CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL)) {
                            CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL_LEGACY -> "Legacy"
                            CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL_LIMITED -> "Limited"
                            CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL_FULL -> "Full"
                            CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL_3 -> "Level 3"
                            CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL_EXTERNAL -> "External"
                            else -> "Unknown"
                        }
                    val focals = chars.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS)?.toList() ?: emptyList()
                    CameraSummary(id, facing, level, focals)
                }.getOrNull()
            }
        }.getOrDefault(emptyList())

    private fun readHardwareFeatures(ctx: Context): List<String> =
        runCatching {
            ctx.packageManager.systemAvailableFeatures
                .mapNotNull { it.name }
                .distinct()
                .sorted()
        }.getOrDefault(emptyList())

    private fun readThermalStatus(ctx: Context): String? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
        return runCatching {
            val pm = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
            DeviceMetricsMath.mapThermalStatus(pm.currentThermalStatus)
        }.getOrNull()
    }

    private fun readWidevineLevel(): String? {
        var drm: MediaDrm? = null
        return try {
            drm = MediaDrm(WIDEVINE_UUID)
            drm.getPropertyString("securityLevel").takeIf { it.isNotBlank() }
        } catch (_: Exception) {
            null
        } finally {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    drm?.close()
                } else {
                    @Suppress("DEPRECATION")
                    drm?.release()
                }
            } catch (_: Exception) {
                // Ignore cleanup failure
            }
        }
    }
}
