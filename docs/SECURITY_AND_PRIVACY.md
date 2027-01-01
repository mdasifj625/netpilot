# Security, Privacy & Permissions (`v2.0.0`)

NetPilot is local-only, ad-free, and designed to be transparent about platform boundaries and cryptographic guarantees.

---

## 1. Security Posture

- **Local-only:** No backend servers, accounts, cloud sync, analytics SDKs, or ads.
- **Android hardening:** `allowBackup="false"` and `usesCleartextTraffic="false"` configured via Expo plugins.
- **HTTPS-only speed tests:** Cleartext HTTP endpoints are rejected before dispatch; bounded **8 s / 250 MB** phase caps prevent runaway usage.
- **No arbitrary shell execution:** NetPilot never executes `su` or shell commands; ADB commands in the guide are copy-only read-only `dumpsys` references ([ADR-0006](ADR/0006-adb-import-only-no-shell.md)).
- **Validated imports:**
  - Database restore JSON: **Zod-validated**, **10 MB** max (`restoreValidator.ts`).
  - ADB `dumpsys` paste import: **Zod-validated**, **100 KB** max (`adb-guide.tsx`).
- **Android Lint enabled:** Security and permission lint checks remain active across all 8 native TurboModules.

---

## 2. Privacy & Export Redaction

- **Redaction ON by default** in the **History → Diagnostic Report Builder** (`JSON`, `CSV`, printable `HTML`): strips **SSID**, **BSSID**, **Public IP**, **Cell ID / CGI**, and **GPS coordinates** unless the user explicitly toggles redaction off.
- **Public IP / ISP lookup** is **OFF by default** in Settings.
- **Data retention:** Default **30 days** (`7 / 30 / 90 / 180 / Indefinite`). Auto-cleanup never deletes user-created `diagnostic_reports` or `app_settings`.

---

## 3. Honest Technical Disclaimers

- **SQLite encryption:** Ordinary `netpilot.db` uses Android OS **File-Based Encryption (FBE)**, **not** app-layer SQLCipher encryption ([ADR-0008](ADR/0008-sqlcipher-keystore-evaluation.md)).
- **JWT tool:** Developer Toolbox JWT decoder performs **local Base64URL decode only — NOT signature verification**.
- **Battery capacity:** Capacity estimates are **estimates (not factory-verified)**; NetPilot never claims battery degradation from voltage alone.
- **CPU%:** Never promised in real time where SELinux/Android API restricts access.
- **ICMP vs HTTP:** ICMP packet loss is reported separately from HTTP/TCP reachability failures.

---

## 4. Runtime Permissions

Every protected call is guarded with `checkSelfPermission` and handles `SecurityException` / `UnsupportedOperationException` with explicit `Unavailable` results.

| Permission | Used By | Purpose | If Denied |
| --- | --- | --- | --- |
| `ACCESS_FINE_LOCATION` | Cellular, Wi-Fi, GPS Speedometer | Cell tower IDs, SSID/BSSID, Wi-Fi scans, GPS fixes | Shows `PermissionCard`; affected fields show `Unavailable` |
| `ACCESS_COARSE_LOCATION` | Cellular, Wi-Fi | Approximate fallback | Same as above (fine preferred on API 29+) |
| `READ_PHONE_STATE` | Cellular | Dual-SIM subscription metadata, network type | SIM metadata marked `Unavailable` |
| `ACCESS_BACKGROUND_LOCATION` | GPS Speedometer (opt-in) | Screen-off trip recording with visible notification | Recording continues while app stays open |
| `INTERNET` | Speed test, LAN, DNS, optional IP lookup | User-initiated probes | Fails cleanly with typed error |

**Never requested:** `READ_CONTACTS`, `READ_SMS`, `CAMERA` (uses `CameraManager.getCameraCharacteristics()`), `RECORD_AUDIO`, root/super-user, or ad IDs.

---

## 5. Reporting a Vulnerability

Do **not** report security vulnerabilities through public GitHub issues.

Email **mdasifj625@users.noreply.github.com** with a description and reproduction steps. We aim to acknowledge reports within 48 hours.
