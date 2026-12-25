package com.superhero.netpilot.lan

import android.content.Context
import com.superhero.netpilot.lan.utils.LanScannerHelper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

class LanScannerModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val isScanning = AtomicBoolean(false)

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

    override fun definition() =
        ModuleDefinition {
            Name("LanScanner")

            Events("onDeviceFound", "onScanProgress", "onScanFinished")

            OnDestroy {
                isScanning.set(false)
                scanExecutor?.shutdownNow()
                scanExecutor = null
            }

            Function("getSubnetCidr") {
                return@Function LanScannerHelper.getLocalSubnetRange(context)?.cidr
            }

            Function("startScan") {
                if (!isScanning.compareAndSet(false, true)) return@Function false
                startPingSweep()
                return@Function true
            }

            Function("stopScan") {
                isScanning.set(false)
                scanExecutor?.shutdownNow()
                scanExecutor = null
                return@Function true
            }

            AsyncFunction("scanDevicePorts") { ip: String, customPorts: List<Int>? ->
                if (!LanScannerHelper.isValidIpv4(ip)) return@AsyncFunction emptyList<Int>()
                val ports =
                    if (!customPorts.isNullOrEmpty()) {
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
                                synchronized(openPorts) {
                                    openPorts.add(port)
                                }
                            } catch (_: Exception) {
                                // Closed or filtered
                            } finally {
                                latch.countDown()
                            }
                        }
                    }

                    latch.await(20, TimeUnit.SECONDS)
                } finally {
                    threadPool.shutdownNow()
                }
                return@AsyncFunction openPorts.sorted()
            }

            AsyncFunction("pingHost") { host: String, count: Int ->
                val cleanCount = count.coerceIn(1, 20)
                val rtts = mutableListOf<Double>()
                var transmitted = 0
                for (i in 1..cleanCount) {
                    transmitted++
                    val res = LanScannerHelper.pingOnce(host, 2)
                    if (res.reachable && res.rttMs >= 0) {
                        rtts.add(res.rttMs)
                    } else {
                        // Fallback TCP probe on port 443 for networks blocking ICMP
                        val tcpRes = LanScannerHelper.tcpPing(host, 443, 1500)
                        if (tcpRes.reachable && tcpRes.rttMs >= 0) {
                            rtts.add(tcpRes.rttMs)
                        }
                    }
                    if (i < cleanCount) Thread.sleep(150)
                }
                val received = rtts.size
                val lossPct = if (transmitted > 0) ((transmitted - received) * 100.0) / transmitted else 100.0
                val min = rtts.minOrNull() ?: -1.0
                val max = rtts.maxOrNull() ?: -1.0
                val avg = if (rtts.isNotEmpty()) rtts.average() else -1.0
                var jitter = 0.0
                if (rtts.size > 1) {
                    for (idx in 0 until rtts.size - 1) {
                        jitter += kotlin.math.abs(rtts[idx + 1] - rtts[idx])
                    }
                    jitter /= (rtts.size - 1)
                }
                return@AsyncFunction mapOf(
                    "host" to host,
                    "transmitted" to transmitted,
                    "received" to received,
                    "lossPercent" to lossPct,
                    "minMs" to min,
                    "avgMs" to avg,
                    "maxMs" to max,
                    "jitterMs" to jitter,
                    "samples" to rtts,
                )
            }

            AsyncFunction("benchmarkDns") { domain: String, servers: List<String> ->
                val targetDomain = domain.trim().ifEmpty { "cloudflare.com" }
                val results =
                    servers.map { server ->
                        val ms = LanScannerHelper.queryDnsLatencyMs(server, targetDomain)
                        mapOf("server" to server, "latencyMs" to ms, "ok" to (ms >= 0))
                    }
                return@AsyncFunction results
            }

            AsyncFunction("runTraceroute") { host: String, maxHops: Int ->
                val limit = maxHops.coerceIn(1, 20)
                val hops = mutableListOf<Map<String, Any?>>()
                for (ttl in 1..limit) {
                    val hop = LanScannerHelper.traceHop(host, ttl, 1)
                    hops.add(hop)
                    if (hop["reached"] == true) break
                }
                return@AsyncFunction hops
            }

            Function("sendWakeOnLan") { macAddress: String ->
                return@Function LanScannerHelper.sendWakeOnLan(macAddress)
            }
        }

    private fun startPingSweep() {
        val coordinator = Executors.newSingleThreadExecutor()
        coordinator.execute {
            val threadPool = Executors.newFixedThreadPool(40)
            scanExecutor = threadPool
            val activeCount = AtomicInteger(0)
            val scannedCount = AtomicInteger(0)

            try {
                val range = LanScannerHelper.getLocalSubnetRange(context)
                if (range == null || range.hosts.isEmpty()) {
                    isScanning.set(false)
                    sendEvent("onScanFinished", mapOf("devicesCount" to 0))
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
                                sendEvent(
                                    "onDeviceFound",
                                    mapOf(
                                        "ip" to ip,
                                        "hostname" to hostname,
                                        "ping" to pingResult.rttMs,
                                    ),
                                )
                            }
                        } finally {
                            val done = scannedCount.incrementAndGet()
                            sendEvent("onScanProgress", mapOf("progress" to (done.toFloat() / totalHosts)))
                        }
                    }
                }

                threadPool.shutdown()
                threadPool.awaitTermination(35, TimeUnit.SECONDS)
                sendEvent("onScanFinished", mapOf("devicesCount" to activeCount.get()))
            } catch (_: Exception) {
                sendEvent("onScanFinished", mapOf("devicesCount" to activeCount.get()))
            } finally {
                threadPool.shutdownNow()
                scanExecutor = null
                isScanning.set(false)
                coordinator.shutdown()
            }
        }
    }
}
