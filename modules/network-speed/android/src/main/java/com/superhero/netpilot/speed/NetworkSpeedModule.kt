package com.superhero.netpilot.speed

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import okhttp3.Call
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import java.io.IOException
import java.io.InputStream
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicLong
import kotlin.math.abs

class NetworkSpeedModule : Module() {
    private val context: Context?
        get() = appContext.reactContext

    private val client =
        OkHttpClient
            .Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .addInterceptor { chain ->
                val original = chain.request()
                val host = original.url.host.lowercase()
                val builder = original.newBuilder()
                // Only attach Cloudflare-specific headers when actually targeting Cloudflare
                if (host == "speed.cloudflare.com" || host.endsWith(".cloudflare.com")) {
                    builder
                        .header("Referer", "https://speed.cloudflare.com/")
                        .header("Origin", "https://speed.cloudflare.com")
                }
                chain.proceed(builder.build())
            }.build()

    private val isRunning = AtomicBoolean(false)
    private val activeCalls = CopyOnWriteArrayList<Call>()
    private val executor = Executors.newSingleThreadExecutor()

    override fun definition() =
        ModuleDefinition {
            Name("NetworkSpeed")

            Events(
                "onSpeedTestProgress",
                "onSpeedTestFinished",
                "onPingFinished",
                "onPingProgress",
                "onLoadedLatency",
                "onSpeedTestError",
            )

            OnDestroy {
                cancelActiveTest()
                executor.shutdownNow()
            }

            Function("startSpeedTest") { downloadUrl: String, uploadUrl: String, isMulti: Boolean ->
                val dl = downloadUrl.toHttpUrlOrNull()
                val ul = uploadUrl.toHttpUrlOrNull()
                if (dl == null || ul == null || dl.scheme != "https" || ul.scheme != "https") {
                    sendEvent("onSpeedTestError", mapOf("phase" to "unknown", "message" to "Invalid HTTPS speed test endpoint."))
                    return@Function false
                }
                if (!isRunning.compareAndSet(false, true)) return@Function false
                runSpeedTest(dl.toString(), ul.toString(), isMulti)
                return@Function true
            }

            Function("stopSpeedTest") {
                cancelActiveTest()
                return@Function true
            }
        }

    private fun cancelActiveTest() {
        isRunning.set(false)
        for (call in activeCalls) {
            try {
                call.cancel()
            } catch (_: Exception) {
                // Ignore
            }
        }
        activeCalls.clear()
    }

    private fun runSpeedTest(
        downloadUrl: String,
        uploadUrl: String,
        isMulti: Boolean,
    ) {
        executor.execute {
            try {
                // Step 1: Idle Ping & Jitter
                val pingOk = runPingTest(downloadUrl)
                if (!isRunning.get()) return@execute
                if (!pingOk) {
                    sendEvent(
                        "onSpeedTestError",
                        mapOf(
                            "phase" to "ping",
                            "message" to "Unable to reach test server. Check your internet connection.",
                        ),
                    )
                    return@execute
                }

                // Step 2: Download Test + loaded latency probe
                val dlOk = runDownloadTest(downloadUrl, isMulti)
                if (!isRunning.get()) return@execute
                if (!dlOk) {
                    sendEvent(
                        "onSpeedTestError",
                        mapOf(
                            "phase" to "download",
                            "message" to "Download test failed. The server may be blocked or rate-limited.",
                        ),
                    )
                    return@execute
                }

                // Step 3: Upload Test + loaded latency probe
                val ulOk = runUploadTest(uploadUrl, isMulti)
                if (!isRunning.get()) return@execute
                if (!ulOk) {
                    sendEvent(
                        "onSpeedTestError",
                        mapOf(
                            "phase" to "upload",
                            "message" to "Upload test failed. Check your connection or try another server.",
                        ),
                    )
                }
            } catch (e: Exception) {
                Log.e("NetworkSpeed", "Speed test error", e)
                if (isRunning.get()) {
                    sendEvent("onSpeedTestError", mapOf("phase" to "unknown", "message" to (e.message ?: "Speed test failed.")))
                }
            } finally {
                activeCalls.clear()
                isRunning.set(false)
            }
        }
    }

    private fun buildBasePingUrl(url: String): String =
        try {
            val parsed = url.toHttpUrlOrNull()
            if (parsed != null) {
                HttpUrl
                    .Builder()
                    .scheme(parsed.scheme)
                    .host(parsed.host)
                    .port(parsed.port)
                    .build()
                    .toString()
            } else {
                url
            }
        } catch (_: Exception) {
            url
        }

    private fun runPingTest(url: String): Boolean {
        val latencies = mutableListOf<Double>()
        val pingUrl = buildBasePingUrl(url)
        val request =
            Request
                .Builder()
                .url(pingUrl)
                .head()
                .build()

        // Warm-up request (discards DNS/TLS handshake cost from measured ping)
        try {
            val warmupCall = client.newCall(request)
            activeCalls.add(warmupCall)
            try {
                warmupCall.execute().close()
            } finally {
                activeCalls.remove(warmupCall)
            }
        } catch (_: IOException) {
            // Continue into measured probes
        }

        val totalProbes = 6
        for (i in 1..totalProbes) {
            if (!isRunning.get()) return false
            val start = System.nanoTime()
            var currentPing = -1.0
            try {
                val call = client.newCall(request)
                activeCalls.add(call)
                try {
                    call.execute().use {
                        val latency = (System.nanoTime() - start) / 1_000_000.0
                        latencies.add(latency)
                        currentPing = latency
                    }
                } finally {
                    activeCalls.remove(call)
                }
            } catch (_: IOException) {
                // Probe failed
            }

            sendEvent(
                "onPingProgress",
                mapOf(
                    "pingMs" to currentPing,
                    "progress" to (i.toFloat() / totalProbes.toFloat()),
                ),
            )
            if (i < totalProbes && isRunning.get()) Thread.sleep(120)
        }

        if (latencies.isEmpty()) return false
        val ping = latencies.average()
        var jitter = 0.0
        if (latencies.size > 1) {
            for (i in 0 until latencies.size - 1) {
                jitter += abs(latencies[i + 1] - latencies[i])
            }
            jitter /= (latencies.size - 1)
        }
        sendEvent("onPingFinished", mapOf("pingMs" to ping, "jitterMs" to jitter))
        return true
    }

    private fun startLoadedLatencyProbe(
        phase: String,
        url: String,
    ): ScheduledExecutorService {
        val pingUrl = buildBasePingUrl(url)
        val probeScheduler = Executors.newSingleThreadScheduledExecutor()
        val samples = mutableListOf<Double>()
        probeScheduler.scheduleAtFixedRate({
            if (!isRunning.get()) return@scheduleAtFixedRate
            try {
                val request =
                    Request
                        .Builder()
                        .url(pingUrl)
                        .head()
                        .build()
                val start = System.nanoTime()
                val call = client.newCall(request)
                activeCalls.add(call)
                try {
                    call.execute().use {
                        val ms = (System.nanoTime() - start) / 1_000_000.0
                        samples.add(ms)
                        sendEvent("onLoadedLatency", mapOf("phase" to phase, "latencyMs" to samples.average()))
                    }
                } finally {
                    activeCalls.remove(call)
                }
            } catch (_: Exception) {
                // Ignore transient probe failures during saturation
            }
        }, 1200, 1200, TimeUnit.MILLISECONDS)
        return probeScheduler
    }

    private fun isWifiConnection(): Boolean {
        val ctx = context ?: return false
        val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
        val activeNetwork = cm.activeNetwork ?: return false
        val capabilities = cm.getNetworkCapabilities(activeNetwork) ?: return false
        return capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
    }

    private fun runDownloadTest(
        url: String,
        isMulti: Boolean,
    ): Boolean {
        val isWifi = isWifiConnection()
        val threadCount = if (isMulti) (if (isWifi) 6 else 4) else 1
        val downloadExecutor = Executors.newFixedThreadPool(threadCount)
        val latencyProbe = startLoadedLatencyProbe("download", url)

        val totalBytesRead = AtomicLong(0L)
        val successfulStreams = AtomicLong(0L)
        val startTime = System.currentTimeMillis()
        val durationLimit = 8000L
        val latch = CountDownLatch(threadCount)

        try {
            for (i in 0 until threadCount) {
                downloadExecutor.execute {
                    try {
                        val request = Request.Builder().url(url).build()
                        val call = client.newCall(request)
                        activeCalls.add(call)
                        try {
                            call.execute().use { response ->
                                if (response.isSuccessful) {
                                    val body = response.body
                                    if (body != null) {
                                        successfulStreams.incrementAndGet()
                                        val inputStream: InputStream = body.byteStream()
                                        val buffer = ByteArray(32768)
                                        var bytesRead: Int
                                        while (inputStream.read(buffer).also { bytesRead = it } != -1 && isRunning.get()) {
                                            totalBytesRead.addAndGet(bytesRead.toLong())
                                            if (System.currentTimeMillis() - startTime >= durationLimit) break
                                        }
                                    }
                                } else {
                                    Log.e("NetworkSpeed", "Download stream failed: HTTP ${response.code}")
                                }
                            }
                        } finally {
                            activeCalls.remove(call)
                        }
                    } catch (e: Exception) {
                        if (isRunning.get()) Log.e("NetworkSpeed", "Download stream exception", e)
                    } finally {
                        latch.countDown()
                    }
                }
            }

            var lastUpdate = System.currentTimeMillis()
            var smoothedSpeed = 0.0
            while (isRunning.get()) {
                val now = System.currentTimeMillis()
                val elapsed = now - startTime
                if (elapsed >= durationLimit || latch.count == 0L) break

                if (now - lastUpdate >= 100) {
                    val rawSpeed = calculateSpeedMbps(totalBytesRead.get(), elapsed)
                    smoothedSpeed = if (smoothedSpeed == 0.0) rawSpeed else smoothedSpeed * 0.65 + rawSpeed * 0.35
                    sendEvent(
                        "onSpeedTestProgress",
                        mapOf(
                            "type" to "download",
                            "speedMbps" to smoothedSpeed,
                            "progress" to (elapsed.toFloat() / durationLimit),
                        ),
                    )
                    lastUpdate = now
                }
                Thread.sleep(60)
            }

            downloadExecutor.shutdownNow()
            latencyProbe.shutdownNow()
            try {
                downloadExecutor.awaitTermination(2, TimeUnit.SECONDS)
            } catch (_: Exception) {
            }

            if (!isRunning.get()) return false
            if (successfulStreams.get() == 0L || totalBytesRead.get() == 0L) return false

            val finalSpeed = calculateSpeedMbps(totalBytesRead.get(), System.currentTimeMillis() - startTime)
            sendEvent("onSpeedTestFinished", mapOf("type" to "download", "averageSpeedMbps" to finalSpeed))
            return true
        } catch (e: Exception) {
            Log.e("NetworkSpeed", "Download test error", e)
            downloadExecutor.shutdownNow()
            latencyProbe.shutdownNow()
            return false
        }
    }

    private fun runUploadTest(
        url: String,
        isMulti: Boolean,
    ): Boolean {
        val isWifi = isWifiConnection()
        val threadCount = if (isMulti) (if (isWifi) 4 else 2) else 1
        val uploadExecutor = Executors.newFixedThreadPool(threadCount)
        val latencyProbe = startLoadedLatencyProbe("upload", url)

        val uploadBuffer = ByteArray(16384)
        val measuredBytes = AtomicLong(0L)
        val measuredStartMs = AtomicLong(0L)
        val successfulStreams = AtomicLong(0L)
        val overallStartTime = System.currentTimeMillis()
        val warmupMs = 500L
        val durationLimit = 8000L
        val latch = CountDownLatch(threadCount)

        try {
            for (i in 0 until threadCount) {
                uploadExecutor.execute {
                    val requestBody =
                        object : RequestBody() {
                            override fun contentType(): MediaType? = "application/octet-stream".toMediaTypeOrNull()

                            override fun contentLength(): Long = -1L

                            override fun writeTo(sink: okio.BufferedSink) {
                                val streamStart = System.currentTimeMillis()
                                while (isRunning.get()) {
                                    val now = System.currentTimeMillis()
                                    val elapsed = now - streamStart
                                    if (elapsed >= durationLimit) break

                                    sink.write(uploadBuffer, 0, uploadBuffer.size)
                                    sink.flush()

                                    // Ignore initial TCP slow-start & buffer fill burst
                                    if (now - overallStartTime >= warmupMs) {
                                        measuredStartMs.compareAndSet(0L, now)
                                        measuredBytes.addAndGet(uploadBuffer.size.toLong())
                                    }
                                }
                            }
                        }

                    try {
                        val request =
                            Request
                                .Builder()
                                .url(url)
                                .post(requestBody)
                                .build()
                        val call = client.newCall(request)
                        activeCalls.add(call)
                        try {
                            call.execute().use { response ->
                                if (response.isSuccessful) {
                                    successfulStreams.incrementAndGet()
                                } else {
                                    Log.e("NetworkSpeed", "Upload stream failed: HTTP ${response.code}")
                                }
                            }
                        } finally {
                            activeCalls.remove(call)
                        }
                    } catch (e: Exception) {
                        if (isRunning.get()) Log.e("NetworkSpeed", "Upload stream exception", e)
                    } finally {
                        latch.countDown()
                    }
                }
            }

            var lastUpdate = System.currentTimeMillis()
            var smoothedSpeed = 0.0
            while (isRunning.get()) {
                val now = System.currentTimeMillis()
                val elapsed = now - overallStartTime
                if (elapsed >= durationLimit + warmupMs || latch.count == 0L) break

                val mStart = measuredStartMs.get()
                if (mStart > 0L && now - lastUpdate >= 100) {
                    val rawSpeed = calculateSpeedMbps(measuredBytes.get(), now - mStart)
                    smoothedSpeed = if (smoothedSpeed == 0.0) rawSpeed else smoothedSpeed * 0.65 + rawSpeed * 0.35
                    sendEvent(
                        "onSpeedTestProgress",
                        mapOf(
                            "type" to "upload",
                            "speedMbps" to smoothedSpeed,
                            "progress" to (elapsed.toFloat() / (durationLimit + warmupMs)).coerceIn(0f, 1f),
                        ),
                    )
                    lastUpdate = now
                }
                Thread.sleep(60)
            }

            uploadExecutor.shutdownNow()
            latencyProbe.shutdownNow()
            try {
                uploadExecutor.awaitTermination(2, TimeUnit.SECONDS)
            } catch (_: Exception) {
            }

            if (!isRunning.get()) return false
            val mStart = measuredStartMs.get()
            if (mStart == 0L || measuredBytes.get() == 0L) return false

            val finalSpeed = calculateSpeedMbps(measuredBytes.get(), System.currentTimeMillis() - mStart)
            sendEvent("onSpeedTestFinished", mapOf("type" to "upload", "averageSpeedMbps" to finalSpeed))
            return true
        } catch (e: Exception) {
            Log.e("NetworkSpeed", "Upload test error", e)
            uploadExecutor.shutdownNow()
            latencyProbe.shutdownNow()
            return false
        }
    }

    private fun calculateSpeedMbps(
        bytes: Long,
        timeMs: Long,
    ): Double {
        if (timeMs <= 0) return 0.0
        val megabits = (bytes * 8.0) / 1_000_000.0
        val seconds = timeMs / 1000.0
        return megabits / seconds
    }
}
