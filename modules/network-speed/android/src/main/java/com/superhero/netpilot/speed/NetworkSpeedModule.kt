package com.superhero.netpilot.speed

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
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

class NetworkSpeedModule(
    reactContext: ReactApplicationContext,
) : NativeNetworkSpeedSpec(reactContext) {
    private val appContext: Context = reactContext.applicationContext

    private val client =
        OkHttpClient
            .Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .addInterceptor { chain ->
                val original = chain.request()
                val builder = original.newBuilder()
                if (SpeedMath.isCloudflareHost(original.url.host)) {
                    builder
                        .header("Referer", "https://speed.cloudflare.com/")
                        .header("Origin", "https://speed.cloudflare.com")
                }
                chain.proceed(builder.build())
            }.build()

    private val isRunning = AtomicBoolean(false)
    private val activeCalls = CopyOnWriteArrayList<Call>()
    private val executor = Executors.newSingleThreadExecutor()

    override fun getName(): String = NAME

    override fun addListener(eventName: String) {
        // Required for NativeEventEmitter compatibility
    }

    override fun removeListeners(count: Double) {
        // Required for NativeEventEmitter compatibility
    }

    override fun startSpeedTest(
        downloadUrl: String,
        uploadUrl: String,
        isMulti: Boolean,
    ): Boolean {
        val dl = downloadUrl.toHttpUrlOrNull()
        val ul = uploadUrl.toHttpUrlOrNull()
        if (dl == null || ul == null || dl.scheme != "https" || ul.scheme != "https") {
            emitEvent(
                "onSpeedTestError",
                Arguments.createMap().apply {
                    putString("phase", "unknown")
                    putString("message", "Invalid HTTPS speed test endpoint.")
                },
            )
            return false
        }
        if (!isRunning.compareAndSet(false, true)) return false
        runSpeedTest(dl.toString(), ul.toString(), isMulti)
        return true
    }

    override fun stopSpeedTest(): Boolean {
        cancelActiveTest()
        return true
    }

    override fun invalidate() {
        cancelActiveTest()
        executor.shutdownNow()
        super.invalidate()
    }

    private fun emitEvent(
        name: String,
        params: Any,
    ) {
        try {
            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit(name, params)
        } catch (_: Exception) {
            // JS bridge tearing down
        }
    }

    private fun cancelActiveTest() {
        isRunning.set(false)
        for (call in activeCalls) {
            try {
                call.cancel()
            } catch (_: Exception) {
                // Already cancelled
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
                val pingOk = runPingTest(downloadUrl)
                if (!isRunning.get()) return@execute
                if (!pingOk) {
                    emitEvent(
                        "onSpeedTestError",
                        Arguments.createMap().apply {
                            putString("phase", "ping")
                            putString("message", "Unable to reach test server. Check your internet connection.")
                        },
                    )
                    return@execute
                }

                val dlOk = runDownloadTest(downloadUrl, isMulti)
                if (!isRunning.get()) return@execute
                if (!dlOk) {
                    emitEvent(
                        "onSpeedTestError",
                        Arguments.createMap().apply {
                            putString("phase", "download")
                            putString("message", "Download test failed. The server may be blocked or rate-limited.")
                        },
                    )
                    return@execute
                }

                val ulOk = runUploadTest(uploadUrl, isMulti)
                if (!isRunning.get()) return@execute
                if (!ulOk) {
                    emitEvent(
                        "onSpeedTestError",
                        Arguments.createMap().apply {
                            putString("phase", "upload")
                            putString("message", "Upload test failed. Check your connection or try another server.")
                        },
                    )
                }
            } catch (e: Exception) {
                Log.e(NAME, "Speed test error", e)
                if (isRunning.get()) {
                    emitEvent(
                        "onSpeedTestError",
                        Arguments.createMap().apply {
                            putString("phase", "unknown")
                            putString("message", e.message ?: "Speed test failed.")
                        },
                    )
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

        // Warm-up request discards DNS/TLS handshake cost from measured ping
        try {
            val warmupCall = client.newCall(request)
            activeCalls.add(warmupCall)
            try {
                warmupCall.execute().close()
            } finally {
                activeCalls.remove(warmupCall)
            }
        } catch (_: IOException) {
            // Proceed to measured probes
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

            emitEvent(
                "onPingProgress",
                Arguments.createMap().apply {
                    putDouble("pingMs", currentPing)
                    putDouble("progress", i.toDouble() / totalProbes.toDouble())
                },
            )
            if (i < totalProbes && isRunning.get()) Thread.sleep(120)
        }

        if (latencies.isEmpty()) return false
        emitEvent(
            "onPingFinished",
            Arguments.createMap().apply {
                putDouble("pingMs", latencies.average())
                putDouble("jitterMs", SpeedMath.computeJitterMs(latencies))
            },
        )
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
                        emitEvent(
                            "onLoadedLatency",
                            Arguments.createMap().apply {
                                putString("phase", phase)
                                putDouble("latencyMs", samples.average())
                            },
                        )
                    }
                } finally {
                    activeCalls.remove(call)
                }
            } catch (_: Exception) {
                // Transient probe failure during saturation
            }
        }, 1200, 1200, TimeUnit.MILLISECONDS)
        return probeScheduler
    }

    private fun isWifiConnection(): Boolean =
        try {
            val cm = appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
            val activeNetwork = cm.activeNetwork ?: return false
            val capabilities = cm.getNetworkCapabilities(activeNetwork) ?: return false
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
        } catch (_: Exception) {
            false
        }

    private fun runDownloadTest(
        url: String,
        isMulti: Boolean,
    ): Boolean {
        val threadCount = if (isMulti) (if (isWifiConnection()) 6 else 4) else 1
        val downloadExecutor = Executors.newFixedThreadPool(threadCount)
        val latencyProbe = startLoadedLatencyProbe("download", url)

        val totalBytesRead = AtomicLong(0L)
        val successfulStreams = AtomicLong(0L)
        val startTime = System.currentTimeMillis()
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
                                        val buffer = ByteArray(SpeedMath.READ_BUFFER_BYTES)
                                        var bytesRead: Int
                                        while (inputStream.read(buffer).also { bytesRead = it } != -1 && isRunning.get()) {
                                            val total = totalBytesRead.addAndGet(bytesRead.toLong())
                                            if (!SpeedMath.isWithinBudget(System.currentTimeMillis() - startTime, total)) {
                                                break
                                            }
                                        }
                                    }
                                }
                            }
                        } finally {
                            activeCalls.remove(call)
                        }
                    } catch (e: Exception) {
                        if (isRunning.get()) Log.e(NAME, "Download stream exception", e)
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
                if (!SpeedMath.isWithinBudget(elapsed, totalBytesRead.get()) || latch.count == 0L) break

                if (now - lastUpdate >= 100) {
                    val rawSpeed = SpeedMath.calculateSpeedMbps(totalBytesRead.get(), elapsed)
                    smoothedSpeed = if (smoothedSpeed == 0.0) rawSpeed else smoothedSpeed * 0.65 + rawSpeed * 0.35
                    val progress =
                        maxOf(
                            elapsed.toDouble() / SpeedMath.MAX_PHASE_DURATION_MS,
                            totalBytesRead.get().toDouble() / SpeedMath.MAX_PHASE_BYTES,
                        ).coerceIn(0.0, 1.0)
                    emitEvent(
                        "onSpeedTestProgress",
                        Arguments.createMap().apply {
                            putString("type", "download")
                            putDouble("speedMbps", smoothedSpeed)
                            putDouble("progress", progress)
                        },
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
                // Continue cleanup
            }

            if (!isRunning.get()) return false
            if (successfulStreams.get() == 0L || totalBytesRead.get() == 0L) return false

            val finalSpeed = SpeedMath.calculateSpeedMbps(totalBytesRead.get(), System.currentTimeMillis() - startTime)
            emitEvent(
                "onSpeedTestFinished",
                Arguments.createMap().apply {
                    putString("type", "download")
                    putDouble("averageSpeedMbps", finalSpeed)
                },
            )
            return true
        } catch (e: Exception) {
            Log.e(NAME, "Download test error", e)
            downloadExecutor.shutdownNow()
            latencyProbe.shutdownNow()
            return false
        }
    }

    private fun runUploadTest(
        url: String,
        isMulti: Boolean,
    ): Boolean {
        val threadCount = if (isMulti) (if (isWifiConnection()) 4 else 2) else 1
        val uploadExecutor = Executors.newFixedThreadPool(threadCount)
        val latencyProbe = startLoadedLatencyProbe("upload", url)

        val uploadBuffer = ByteArray(SpeedMath.WRITE_BUFFER_BYTES)
        val measuredBytes = AtomicLong(0L)
        val measuredStartMs = AtomicLong(0L)
        val successfulStreams = AtomicLong(0L)
        val overallStartTime = System.currentTimeMillis()
        val warmupMs = 500L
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
                                    if (!SpeedMath.isWithinBudget(now - streamStart, measuredBytes.get())) break

                                    sink.write(uploadBuffer, 0, uploadBuffer.size)
                                    sink.flush()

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
                                }
                            }
                        } finally {
                            activeCalls.remove(call)
                        }
                    } catch (e: Exception) {
                        if (isRunning.get()) Log.e(NAME, "Upload stream exception", e)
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
                if (!SpeedMath.isWithinBudget(elapsed, measuredBytes.get(), SpeedMath.MAX_PHASE_DURATION_MS + warmupMs) ||
                    latch.count == 0L
                ) {
                    break
                }

                val mStart = measuredStartMs.get()
                if (mStart > 0L && now - lastUpdate >= 100) {
                    val rawSpeed = SpeedMath.calculateSpeedMbps(measuredBytes.get(), now - mStart)
                    smoothedSpeed = if (smoothedSpeed == 0.0) rawSpeed else smoothedSpeed * 0.65 + rawSpeed * 0.35
                    val progress =
                        (elapsed.toDouble() / (SpeedMath.MAX_PHASE_DURATION_MS + warmupMs)).coerceIn(0.0, 1.0)
                    emitEvent(
                        "onSpeedTestProgress",
                        Arguments.createMap().apply {
                            putString("type", "upload")
                            putDouble("speedMbps", smoothedSpeed)
                            putDouble("progress", progress)
                        },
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
                // Continue cleanup
            }

            if (!isRunning.get()) return false
            val mStart = measuredStartMs.get()
            if (mStart == 0L || measuredBytes.get() == 0L) return false

            val finalSpeed = SpeedMath.calculateSpeedMbps(measuredBytes.get(), System.currentTimeMillis() - mStart)
            emitEvent(
                "onSpeedTestFinished",
                Arguments.createMap().apply {
                    putString("type", "upload")
                    putDouble("averageSpeedMbps", finalSpeed)
                },
            )
            return true
        } catch (e: Exception) {
            Log.e(NAME, "Upload test error", e)
            uploadExecutor.shutdownNow()
            latencyProbe.shutdownNow()
            return false
        }
    }

    companion object {
        const val NAME = "NetPilotNetworkSpeed"
    }
}
