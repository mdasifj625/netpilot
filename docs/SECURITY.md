# Security Policy & Posture

## Supported Versions

The `main` branch and latest release tag receive security updates.

## NetPilot Security Posture (`v2.0.0`)

- **Local-only architecture:** No backend, accounts, cloud sync, analytics, or ads.
- **Transport & backup hardening:** `allowBackup="false"` and `usesCleartextTraffic="false"`. Speed tests enforce HTTPS only with bounded duration/byte caps (**8 s / 250 MB** per phase).
- **No arbitrary shell execution:** NetPilot never invokes `su` or shell commands; ADB commands are copy-only read-only references.
- **Safe import/restore validation:**
  - Database restore payloads validated via **Zod** with a **10 MB** safety cap.
  - ADB `dumpsys` imports validated via **Zod** with a **100 KB** safety cap.
- **Privacy by default in exports:** Diagnostic Report Builder enables **redaction ON by default** (strips SSID, BSSID, Public IP, Cell ID/CGI, and GPS coordinates).
- **Honest cryptographic disclaimers:**
  - JWT tool is **local decode only (NOT signature verification)**.
  - Ordinary SQLite (`netpilot.db`) relies on Android OS File-Based Encryption (FBE), **not** app-layer SQLCipher encryption ([ADR-0008](ADR/0008-sqlcipher-keystore-evaluation.md)).
- **Android Lint enabled:** Security/permission lint checks stay active across all 8 TurboModules.

## Reporting a Vulnerability

Please do **not** report security vulnerabilities through public GitHub issues.

Email **mdasifj625@users.noreply.github.com** with a clear description and reproduction steps. We aim to acknowledge reports within 48 hours.
