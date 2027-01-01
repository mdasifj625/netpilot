# NetPilot Database Architecture (`netpilot.db`)

Local-only SQLite database managed via `src/infrastructure/database/` with `expo-sqlite` + Drizzle ORM (`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;`). See [ADR-0002](ADR/0002-sqlite-versioned-migrations.md) and [ADR-0008](ADR/0008-sqlcipher-keystore-evaluation.md).

> **Encryption Honesty Notice:** Ordinary `netpilot.db` relies on Android OS **File-Based Encryption (FBE)** and app-private internal storage with backups disabled (`allowBackup=false`). It is **not** app-layer SQLCipher-encrypted unless `expo.sqlite.useSQLCipher` is verified and enabled (`ADR-0008`). No passwords, IMEI, IMSI, or auth tokens are stored.

---

## Versioning & Migration Strategy

- Schema versions are tracked strictly via SQLite **`PRAGMA user_version`** and mirrored in **`schema_migrations`**.
- Each migration in `src/infrastructure/database/migrations/` runs inside a single transaction (`BEGIN ... COMMIT` / `ROLLBACK`).
- **Migration `v1` (`0001_initial_schema`)** creates all 14 tables and indexes idempotently.

## Entity Relationship Diagram

```mermaid
erDiagram
    monitoring_sessions ||--o{ network_events : "logs"
    monitoring_sessions ||--o{ cell_snapshots : "captures"
    monitoring_sessions ||--o{ wifi_snapshots : "captures"
    monitoring_sessions ||--o{ network_snapshots : "captures"
    monitoring_sessions ||--o{ sensor_readings : "records (opt-in)"
    monitoring_sessions ||--o{ battery_samples : "logs"

    schema_migrations {
        int version PK
        int applied_at
        text description
    }
    device_profile {
        int id PK
        int captured_at
        text manufacturer
        text model
        text codename
        text android_version
        int api_level
        text profile_json
    }
    monitoring_sessions {
        int id PK
        int started_at
        int ended_at
        text mode
        int battery_saver
        text status
        int event_count
        text notes
    }
    network_snapshots {
        int id PK
        int session_id FK
        int timestamp
        text transport
        int is_validated
        int is_metered
        int vpn_active
        text ipv4
        text ipv6
        text gateway
        text dns
        text interface_name
        text source
    }
    cell_snapshots {
        int id PK
        int session_id FK
        int timestamp
        int sim_slot
        int subscription_id
        text carrier
        text radio_tech
        text network_type
        int band
        int earfcn
        int pci
        int tac
        int cid
        int rsrp
        int rsrq
        int rssi
        int sinr
        int cqi
        int is_roaming
        int is_stale
        int sample_age_ms
        text source
    }
    wifi_snapshots {
        int id PK
        int session_id FK
        int timestamp
        text ssid
        text bssid
        int rssi_dbm
        int freq_mhz
        int channel
        int width_mhz
        text standard
        text security
        int rx_link_mbps
        int tx_link_mbps
        int nearby_count
        text source
    }
    speed_test_results {
        int id PK
        int timestamp
        text transport
        text carrier
        text band
        text server_name
        text server_url
        text methodology
        int duration_ms
        int is_multi
        real download_mbps
        real upload_mbps
        real idle_ping_ms
        real jitter_ms
        real loaded_down_ms
        real loaded_up_ms
        real tcp_connect_ms
        real https_latency_ms
        real data_used_mb
        text public_ip_redacted
        text status
    }
    network_events {
        int id PK
        int session_id FK
        int timestamp
        text event_type
        text severity
        text transport
        int sim_slot
        text previous_summary
        text new_summary
        text metadata_json
    }
    sensor_readings {
        int id PK
        int session_id FK
        int timestamp
        text sensor_type
        text sensor_name
        real value_x
        real value_y
        real value_z
        int accuracy
    }
    battery_samples {
        int id PK
        int session_id FK
        int timestamp
        int level_pct
        int voltage_mv
        int current_ua
        int power_mw
        int temp_tenth_c
        text status
        text plugged
        text health
        int charge_counter_uah
    }
    app_settings {
        text key PK
        text value_json
        int updated_at
    }
    diagnostic_reports {
        int id PK
        int created_at
        text title
        text format
        int redacted
        text sections_json
        text payload
        int byte_size
    }
    adb_imports {
        int id PK
        int imported_at
        text source_type
        text parser_version
        text parsed_json
        text warnings_json
    }
    motion_trips {
        int id PK
        text mode
        int started_at
        int ended_at
        int duration_ms
        int moving_ms
        real distance_m
        real avg_speed_mps
        real max_speed_mps
        real elevation_gain_m
        int points_count
        text route_json
    }
```

## Retention Policy

- Options: **`7`**, **`30`**, **`90`**, **`180` days**, or **`Indefinite`** (`null`).
- **Default:** **`30 days`**.
- Applies to time-series/history tables: `network_snapshots`, `cell_snapshots`, `wifi_snapshots`, `speed_test_results`, `network_events`, `monitoring_sessions` (ended only), `sensor_readings`, `battery_samples`, `adb_imports`.
- **`diagnostic_reports` are NEVER deleted automatically.** Users must explicitly confirm deletion.
- **`device_profile`** retains the latest snapshot; **`app_settings`** is never pruned.

## Query Safety, Batching & Integrity

- **Prepared statements / parameterized Drizzle queries only.**
- **Batch writes** wrap bulk inserts (e.g., opt-in sensor recording or neighbor snapshots) in `BEGIN`/`COMMIT` transactions.
- **Pagination** uses `LIMIT`/`OFFSET` (or cursor by `timestamp DESC, id DESC`) for all History lists.
- **Integrity check** runs `PRAGMA integrity_check;` and reports `"ok"` or row-level issues in Privacy Centre.
- **Restore validation** parses imported JSON backups with strict **Zod schemas** (`schemaVersion`, table allowlist, field types, max row/byte limits) before writing inside a single transaction.
