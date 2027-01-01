# ADR-0002: Unified `netpilot.db` Schema with `PRAGMA user_version` Versioned Migrations

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** NetPilot `v1.5.0` used ad-hoc `PRAGMA table_info` checks + `ALTER TABLE` statements across only two tables (`network_history`, `motion_trips`) and swallowed initialization failures. `docs/upgrade.md` Section 18 requires **10 named tables**, foreign keys, indexes, transactions, pagination, prepared statements, batch writes, restore validation, `PRAGMA integrity_check`, and configurable retention (default **30 days**).
- **Decision:**
  1. Create a single SQLite database `netpilot.db` owned exclusively by `src/infrastructure/database/`.
  2. Enforce `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;` on connection open.
  3. Manage schema changes strictly via ordered, idempotent transactional migrations keyed on `PRAGMA user_version` and recorded in `schema_migrations`.
  4. Define all 10 required tables (`device_profile`, `network_snapshots`, `cell_snapshots`, `wifi_snapshots`, `speed_test_results`, `network_events`, `monitoring_sessions`, `sensor_readings`, `app_settings`, `diagnostic_reports`) plus `schema_migrations`, `battery_samples`, `adb_imports`, and preserved `motion_trips`.
  5. Use prepared statements / Drizzle parameterized queries exclusively — never interpolate values into SQL strings.
  6. Implement retention (`7 / 30 / 90 / 180 days / Indefinite`, default **30 days**), strictly exempting user-created `diagnostic_reports` from automatic pruning.
  7. Provide a Zod-validated JSON backup/restore flow and `PRAGMA integrity_check` verification utility accessible from Privacy Centre.
- **Consequences:**
  - *Positive:* Reproducible upgrades, referential integrity, audit trail, safe partial failures (rolled back per migration version), single source of truth.
  - *Negative:* Existing `v1.5.0` installs keep the same `com.superhero.netpilot` package ID and `netpilot.db` file; `motion_trips` is preserved intact via `CREATE TABLE IF NOT EXISTS`, and Stage 6 will add a one-time idempotent copy from legacy `network_history` rows into `speed_test_results`.
