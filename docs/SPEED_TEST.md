# Speed Test Architecture & Endpoint Policy

NetPilot's native speed test runs entirely inside the pure Kotlin TurboModule `modules/network-speed` (`@netpilot/network-speed`).

## Safety Caps & Resource Bounds

| Guard | Limit | Purpose |
| :--- | :--- | :--- |
| Phase duration | **8 seconds** max per download/upload phase | Prevents runaway tests on metered cellular plans |
| Phase payload | **250 MB** max per download/upload phase | Bounds data consumption on gigabit Wi-Fi |
| Read buffer | **32 KB** streaming buffer | Constant memory footprint (never buffers full response) |
| Write buffer | **16 KB** streaming buffer | Constant memory footprint for chunked uploads |
| Concurrency | 1 stream (single) or 4–6 (Wi-Fi) / 2–4 (cellular) | Avoids thread exhaustion and UI blocking |
| Scheme | **HTTPS only** | Cleartext HTTP endpoints are rejected before dispatch |

## Default Endpoint Policy (Cloudflare)

- By default, NetPilot targets Cloudflare's public speed test endpoints (`speed.cloudflare.com`) over HTTPS.
- `Referer` and `Origin` headers are attached **only** when the destination host matches `speed.cloudflare.com` or `*.cloudflare.com`.
- Users may configure custom HTTPS download/upload URLs under **Settings → Speed test server**.

## Honest Metric Disclaimers

- **ICMP loss vs. HTTP failures:** The speed test measures **HTTP HEAD** latency and jitter over TLS (after one warm-up request). LAN/dashboard ping separately reports `icmpReceived` and `tcpFallbackReceived` so ICMP packet loss is never conflated with HTTP request failures.
- **Loaded latency (bufferbloat):** Measured via periodic HTTP HEAD probes during active download/upload saturation.
- **Data usage:** A single multi-stream test on fast Wi-Fi can transfer up to **500 MB** combined (250 MB down + 250 MB up cap).
