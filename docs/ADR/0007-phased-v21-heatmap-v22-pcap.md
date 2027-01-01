# ADR-0007: Phased Release Scope — Deferring Wi-Fi Heatmap (`v2.1`) and VPN Packet Capture (`v2.2`)

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** During `/grill-me` scoping, both Wi-Fi floorplan heatmap mapping and PCAPdroid-style local VPN packet capture (`VpnService`) were considered alongside the complete `docs/upgrade.md` v2.0 suite (including all 20 Developer Toolbox utilities, 11 sensors, ADB importer, monitoring engine, PDF reports, and Privacy Centre).
- **Decision:**
  1. **v2.0** delivers the entire `docs/upgrade.md` specification (Stages 1–7) plus preserved GPS Speedometer & LAN/Ping/DNS/Traceroute/WoL.
  2. **v2.1** adds Wi-Fi heatmap / floorplan mapping (DB/repos stay extensible via `wifi_snapshots` metadata).
  3. **v2.2** evaluates PCAPdroid-style local VPN packet capture as a dedicated, isolated security/privacy initiative with its own threat model, Android `VpnService` foreground rules, and Play Store policy review.
- **Consequences:**
  - *Positive:* Prevents massive scope creep from compromising Stage 1–7 quality, security reviews, and test coverage.
  - *Negative:* Packet capture and floorplan mapping are documented as planned follow-ups rather than shipped in v2.0.
