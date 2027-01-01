# ADR-0006: Advanced Access & ADB — Documentation and Validated Output Import Only

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** `docs/upgrade.md` Section 10 requires an Advanced Access & ADB section explaining ADB, USB/wireless debugging, permission boundaries, legitimate command references, and optional importing of authorized diagnostic output — while strictly forbidding arbitrary shell execution, silent permission escalation, or root dependency.
- **Decision:**
  1. Never execute arbitrary shell commands, invoke `su`, spawn `sh -c`, or bind hidden daemons from NetPilot.
  2. Limit `ProcessBuilder` exclusively to hardened, regex-validated single-binary invocations already required for LAN/ping diagnostics (`ping`).
  3. Provide copyable read-only ADB commands (`dumpsys telephony.registry`, `dumpsys wifi`, `dumpsys battery`, `dumpsys connectivity`, `cmd netstats`, `ip addr`) for the user to run on an authorized host.
  4. Implement strict, versioned Zod parsers for pasting/importing `dumpsys battery` and `dumpsys telephony.registry` output, storing parsed snapshots (never raw arbitrary scripts) in `adb_imports`.
  5. Implement root detection strictly as a **read-only capability indicator**, never assuming root or unlocking restricted mutations.
- **Consequences:**
  - *Positive:* Maintains strong security posture and Play/enterprise hygiene while empowering engineers with real ADB workflows.
  - *Negative:* Users must run ADB commands manually from a computer or Android wireless debugging terminal and paste/import output.
