# ADR-0008: SQLCipher and Android Keystore Evaluation

- **Status:** Accepted (Baseline: Standard SQLite + FBE + Honest Disclosure; SQLCipher Flag Evaluated for Stage 6/7)
- **Date:** 2027-01-01
- **Context:** `docs/upgrade.md` Section 19 requires evaluating Android Keystore and encrypted SQLite, explicitly forbidding claiming ordinary SQLite is encrypted. Inspection of installed `expo-sqlite` (`~58.0.20`) confirms its config plugin (`node_modules/expo-sqlite/plugin/build/withSQLite.js`) exposes `useSQLCipher?: boolean`, setting `expo.sqlite.useSQLCipher` for Android/iOS native builds.
- **Decision:**
  1. **Stage 1 Baseline:** Use standard `expo-sqlite` inside app-private internal storage with `android:allowBackup="false"`, `android:fullBackupContent="false"`, `android:usesCleartextTraffic="false"`, and zero sensitive identifiers (no IMEI, IMSI, passwords, or tokens) stored.
  2. **Honest Disclosure:** State explicitly in `docs/SECURITY.md`, `docs/DATABASE.md`, and the in-app **Privacy Centre** that standard SQLite relies on Android OS **File-Based Encryption (FBE)** rather than an app-layer SQLCipher passphrase, unless SQLCipher is actively enabled and verified on-device.
  3. **Stage 6/7 Opt-In Evaluation:** Benchmark `useSQLCipher: true` + Android Keystore-wrapped 256-bit key (`PRAGMA key`) against APK size, ABI splits (`armeabi-v7a` / `arm64-v8a`), ProGuard/R8 rules, and cold-start latency before enabling by default in production.
  4. **Never** store raw encryption keys in source code, `app.json`, MMKV plaintext, or logs.
- **Consequences:**
  - *Positive:* Zero unverified encryption claims, zero broken native build risk during Stage 1 foundation, concrete path forward via native `expo-sqlite` SQLCipher flag.
  - *Negative:* Until `useSQLCipher` is verified on Android hardware and enabled, an attacker with root/physical bypass on an unlocked device could read unencrypted app-private tables (mitigated by collecting zero credentials/IMEI/IMSI).
