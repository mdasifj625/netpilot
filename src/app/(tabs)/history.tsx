import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import {
  DeviceInfoCard,
  EmptyState,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SettingsShortcutCard,
} from "../../design-system";
import { getDatabaseStatus } from "../../infrastructure/database";

type HistorySegment = "events" | "speed" | "signal" | "trips" | "reports";

export default function HistoryScreen() {
  const [segment, setSegment] = useState<HistorySegment>("events");
  const dbStatus = getDatabaseStatus();

  return (
    <ScreenShell>
      <SegmentedControl<HistorySegment>
        accessibilityLabel="History categories"
        value={segment}
        onChange={setSegment}
        options={[
          { id: "events", label: "Events" },
          { id: "speed", label: "Speed" },
          { id: "signal", label: "Signal" },
          { id: "trips", label: "Trips" },
          { id: "reports", label: "Reports" },
        ]}
      />

      <DeviceInfoCard
        title="Local database status"
        sourceNote="netpilot.db"
        rows={[
          { label: "Availability", value: dbStatus.available ? "Ready" : "Unavailable on web" },
          { label: "Schema version", value: dbStatus.available ? `v${dbStatus.schemaVersion}` : "—" },
          { label: "App-layer encryption", value: "No (OS FBE only — see ADR-0008)" },
          { label: "Default retention", value: "30 days (reports never auto-deleted)" },
        ]}
      />

      {segment === "events" ? (
        <EmptyState
          title="No monitoring events recorded"
          description="The event-driven Network Monitoring Engine (Stage 6) logs meaningful network, radio, validation, and signal-threshold transitions here."
        />
      ) : null}

      {segment === "speed" ? (
        <View style={{ gap: 12 }}>
          <SectionHeader title="Speed test history" />
          <SettingsShortcutCard
            title="Run or view speed tests"
            description="Open the native OkHttp speed & bufferbloat engine."
            onPress={() => router.push("/speed-panel")}
          />
        </View>
      ) : null}

      {segment === "signal" ? (
        <EmptyState
          title="No signal snapshots recorded"
          description="Cellular and Wi-Fi snapshot histories populate automatically once monitoring sessions are active (Stage 6)."
        />
      ) : null}

      {segment === "trips" ? (
        <View style={{ gap: 12 }}>
          <SectionHeader title="GPS trips" />
          <SettingsShortcutCard
            title="Open GPS Speedometer & saved trips"
            description="View, record, or export GPX/CSV trips from the preserved Motion tool."
            onPress={() => router.push("/motion")}
          />
        </View>
      ) : null}

      {segment === "reports" ? (
        <EmptyState
          title="No diagnostic reports saved"
          description="The JSON, CSV, and PDF Report Builder (with default sensitive-identifier redaction and preview) arrives in Stage 6."
        />
      ) : null}
    </ScreenShell>
  );
}
