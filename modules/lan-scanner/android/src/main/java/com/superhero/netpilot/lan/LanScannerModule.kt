package com.superhero.netpilot.lan

import android.content.Context
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.superhero.netpilot.lan.utils.LanMath
import com.superhero.netpilot.lan.utils.LanScannerHelper
import org.json.JSONArray
import org.json.JSONObject
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

class LanScannerModule(
    reactContext: ReactApplicationContext,
) : NativeLanScannerSpec(reactContext) {
    private val appContext: Context = reactContext.applicationContext
    private val isScanning = AtomicBoolean(false)
    private val workExecutor: ExecutorService = Executors.newCachedThreadPool()

    @Volatile
    private var scanExecutor: ExecutorService? = null

    private val defaultPorts =
        listOf(
            21,
            22,
            23,
            25,
            53,
            80,
            111,
            139,
            443,
            445,
            548,
            554,
            631,
            1883,
            1900,
            3306,
            3389,
            5000,
            5353,
            5432,
            5555,
            6379,
            8000,
            8080,
            8081,
            8123,
            8443,
            9100,
            27017,
            32400,
        )

    override fun getName(): String = NAME

    override fun addListener(eventName: String) {
        // Required for NativeEventEmitter compatibility
    }

    override fun removeListeners(count: Double) {
        // Required for NativeEventEmitter compatibility
    }

    override fun getSubnetCidr(): String? = LanScannerHelper.getLocalSubnetRange(appContext)?.cidr

    override fun startScan(): Boolean {
        if (!isScanning.compareAndSet(false, true)) return false
        startPingSweep()
        return true
    }

    override fun stopScan(): Boolean {
        isScanning.set(false)
        scanExecutor?.shutdownNow()
        scanExecutor = null
        return true
    }

    override fun scanDevicePorts(
        ip: String,
        customPortsJson: String,
        promise: Promise,
    ) {
        if (!LanMath.isValidIpv4(ip)) {
            promise.resolve("[]")
            return
        }
        workExecutor.execute {
            val customPorts = parseIntArrayJson(customPortsJson)
            val ports =
                if (customPorts.isNotEmpty()) {
                    customPorts.filter { it in 1..65535 }.distinct()
                } else {
                    defaultPorts
                }
            val openPorts = mutableListOf<Int>()
            val threadPool = Executors.newFixedThreadPool(6)
            val latch = CountDownLatch(ports.size)
            try {
                for (port in ports) {
                    threadPool.execute {
                        try {
                            Socket().use { socket ->
                                socket.connect(InetSocketAddress(ip, port), 650)
                            }
                            synchronized(openPorts) { openPorts.add(port) }
                        } catch (_: Exception) {
                            // Closed or filtered
                        } finally {
                            latch.countDown()
                        }
                    }
                }
                latch.await(20, TimeUnit.SECONDS)
                val out = JSONArray()
                openPorts.sorted().forEach { out.put(it) }
                promise.resolve(out.toString())
            } catch (e: Exception) {
                promise.reject("PORT_SCAN_ERROR", e.message, e)
            } finally {
                threadPool.shutdownNow()
            }
        }
    }

    override fun pingHost(
        host: String,
        count: Double,
        promise: Promise,
    ) {
        val cleanCount = count.toInt().coerceIn(1, 20)
        workExecutor.execute {
            try {
                val rtts = mutableListOf<Double>()
                var icmpReceived = 0
                var tcpFallbackReceived = 0
                var transmitted = 0
                for (i in 1..cleanCount) {
                    transmitted++
                    val res = LanScannerHelper.pingOnce(host, 2)
                    if (res.reachable && res.rttMs >= 0) {
                        rtts.add(res.rttMs)
                        icmpReceived++
                    } else {
                        val tcpRes = LanScannerHelper.tcpPing(host, 443, 1500)
                        if (tcpRes.reachable && tcpRes.rttMs >= 0) {
                            rtts.add(tcpRes.rttMs)
                            tcpFallbackReceived++
                        }
                    }
                    if (i < cleanCount) Thread.sleep(150)
                }
                val received = rtts.size
                val obj =
                    JSONObject().apply {
                        put("host", host)
                        put("transmitted", transmitted)
                        put("received", received)
                        put("icmpReceived", icmpReceived)
                        put("tcpFallbackReceived", tcpFallbackReceived)
                        put("lossPercent", LanMath.computeLossPercent(transmitted, received))
                        put("icmpLossPercent", LanMath.computeLossPercent(transmitted, icmpReceived))
                        put("minMs", rtts.minOrNull() ?: -1.0)
                        put("avgMs", if (rtts.isNotEmpty()) rtts.average() else -1.0)
                        put("maxMs", rtts.maxOrNull() ?: -1.0)
                        put("jitterMs", LanMath.computeJitterMs(rtts))
                        put("samples", JSONArray(rtts))
                    }
                promise.resolve(obj.toString())
            } catch (e: Exception) {
                promise.reject("PING_ERROR", e.message, e)
            }
        }
    }

    override fun benchmarkDns(
        domain: String,
        serversJson: String,
        promise: Promise,
    ) {
        workExecutor.execute {
            try {
                val targetDomain = domain.trim().ifEmpty { "cloudflare.com" }
                val servers = parseStringArrayJson(serversJson)
                val out = JSONArray()
                for (server in servers) {
                    val ms = LanScannerHelper.queryDnsLatencyMs(server, targetDomain)
                    out.put(
                        JSONObject().apply {
                            put("server", server)
                            put("latencyMs", ms)
                            put("ok", ms >= 0)
                        },
                    )
                }
                promise.resolve(out.toString())
            } catch (e: Exception) {
                promise.reject("DNS_BENCHMARK_ERROR", e.message, e)
            }
        }
    }

    override fun runTraceroute(
        host: String,
        maxHops: Double,
        promise: Promise,
    ) {
        val limit = maxHops.toInt().coerceIn(1, 20)
        workExecutor.execute {
            try {
                val out = JSONArray()
                for (ttl in 1..limit) {
                    val hop = LanScannerHelper.traceHop(host, ttl, 1)
                    val obj = JSONObject()
                    hop.forEach { (k, v) -> obj.put(k, v ?: JSONObject.NULL) }
                    out.put(obj)
                    if (hop["reached"] == true) break
                }
                promise.resolve(out.toString())
            } catch (e: Exception) {
                promise.reject("TRACEROUTE_ERROR", e.message, e)
            }
        }
    }

    override fun sendWakeOnLan(macAddress: String): Boolean = LanScannerHelper.sendWakeOnLan(macAddress)

    override fun invalidate() {
        isScanning.set(false)
        scanExecutor?.shutdownNow()
        scanExecutor = null
        workExecutor.shutdownNow()
        super.invalidate()
    }

    private fun startPingSweep() {
        workExecutor.execute {
            val threadPool = Executors.newFixedThreadPool(40)
            scanExecutor = threadPool
            val activeCount = AtomicInteger(0)
            val scannedCount = AtomicInteger(0)

            try {
                val range = LanScannerHelper.getLocalSubnetRange(appContext)
                if (range == null || range.hosts.isEmpty()) {
                    isScanning.set(false)
                    emitEvent(
                        "onScanFinished",
                        Arguments.createMap().apply { putInt("devicesCount", 0) },
                    )
                    return@execute
                }

                val totalHosts = range.hosts.size
                for (ip in range.hosts) {
                    if (!isScanning.get()) break
                    threadPool.execute {
                        if (!isScanning.get()) return@execute
                        try {
                            val pingResult = LanScannerHelper.pingOnce(ip, 1)
                            if (pingResult.reachable && isScanning.get()) {
                                activeCount.incrementAndGet()
                                val hostname = LanScannerHelper.getHostName(ip)
                                emitEvent(
                                    "onDeviceFound",
                                    Arguments.createMap().apply {
                                        putString("ip", ip)
                                        if (hostname != null) putString("hostname", hostname) else putNull("hostname")
                                        putDouble("ping", pingResult.rttMs)
                                    },
                                )
                            }
                        } finally {
                            val done = scannedCount.incrementAndGet()
                            emitEvent(
                                "onScanProgress",
                                Arguments.createMap().apply { putDouble("progress", done.toDouble() / totalHosts) },
                            )
                        }
                    }
                }

                threadPool.shutdown()
                threadPool.awaitTermination(35, TimeUnit.SECONDS)
                emitEvent(
                    "onScanFinished",
                    Arguments.createMap().apply { putInt("devicesCount", activeCount.get()) },
                )
            } catch (_: Exception) {
                emitEvent(
                    "onScanFinished",
                    Arguments.createMap().apply { putInt("devicesCount", activeCount.get()) },
                )
            } finally {
                threadPool.shutdownNow()
                scanExecutor = null
                isScanning.set(false)
            }
        }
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

    private fun parseIntArrayJson(raw: String): List<Int> =
        try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { arr.optInt(it, -1).takeIf { v -> v > 0 } }
        } catch (_: Exception) {
            emptyList()
        }

    private fun parseStringArrayJson(raw: String): List<String> =
        try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { arr.optString(it).takeIf { s -> s.isNotBlank() } }
        } catch (_: Exception) {
            emptyList()
        }

    companion object {
        const val NAME = "NetPilotLanScanner"
    }
}
