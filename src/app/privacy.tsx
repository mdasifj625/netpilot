import React, { useState } from "react";
import { Alert, View } from "react-native";
import { router } from "expo-router";
import {
  DeviceInfoCard,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SettingsShortcutCard,
  StatusBadge,
} from "../design-system";
import {
  checkDatabaseIntegrity,
  getDatabaseStatus,
  RETENTION_OPTIONS,
  runDatabaseRetention,
  type RetentionDays,
} from "../infrastructure/database";
import { useAppStore } from "../store/useAppStore";

export default function PrivacyCentreScreen() {
  const { settings, updateSettings } = useAppStore();
  const [integrityStatus, setIntegrityStatus] = useState<string>("Not checked yet");
  const dbStatus = getDatabaseStatus();

  const handleIntegrityCheck = () => {
    const res = checkDatabaseIntegrity();
    setIntegrityStatus(res.ok ? "OK (passed)" : res.messages.join("; "));
  };

  const handleRunRetention = () => {
    const res = runDatabaseRetention(settings.retentionDays);
    if (res.skipped) {
      Alert.alert(
        "Retention skipped",
        "Retention is set to Indefinite or the database is unavailable on this platform."
      );
      return;
    }
    Alert.alert("Retention complete", `Removed ${res.totalDeleted} expired records. User reports were preserved.`);
  };

  const retentionKey = settings.retentionDays === null ? "null" : String(settings.retentionDays);

  return (
    <ScreenShell>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <StatusBadge label="Zero cloud sync" tone="success" />
        <StatusBadge label="Zero analytics" tone="success" />
        <StatusBadge label="Backups disabled" tone="success" />
        <StatusBadge label="OS FBE only (no SQLCipher yet)" tone="warning" />
      </View>

      <DeviceInfoCard
        title="Stored data & honesty summary"
        sourceNote="netpilot.db"
        rows={[
          { label: "Database file", value: dbStatus.name },
          { label: "Status", value: dbStatus.available ? `Active (v${dbStatus.schemaVersion})` : "Unavailable on web" },
          { label: "App-layer encryption", value: "Not enabled (ADR-0008)" },
          { label: "IMEI / IMSI collected", value: "Never" },
          { label: "Default report redaction", value: "Enabled (SSID, BSSID, IP, Cell ID, GPS)" },
          { label: "Integrity check", value: integrityStatus },
        ]}
      />

      <View style={{ gap: 12 }}>
        <SectionHeader
          title="History retention"
          meta="User-created diagnostic reports are never deleted automatically."
        />
        <SegmentedControl<string>
          accessibilityLabel="History retention period"
          value={retentionKey}
          onChange={(val) => {
            const parsed: RetentionDays = val === "null" ? null : (Number(val) as RetentionDays);
            updateSettings({ retentionDays: parsed });
          }}
          options={RETENTION_OPTIONS.map((opt) => ({
            id: opt.value === null ? "null" : String(opt.value),
            label: opt.value === null ? "Forever" : `${opt.value}d`,
          }))}
        />
      </View>

      <View style={{ gap: 12 }}>
        <SectionHeader title="Privacy actions" />
        <SettingsShortcutCard
          title="Run database integrity check"
          description="Executes PRAGMA integrity_check on netpilot.db."
          onPress={handleIntegrityCheck}
        />
        <SettingsShortcutCard
          title="Apply retention cleanup now"
          description="Deletes history rows older than the configured retention period while preserving reports."
          onPress={handleRunRetention}
        />
        <SettingsShortcutCard
          title="Review Android permissions"
          description="Open NetPilot App Info or System Settings to inspect or revoke granted permissions."
          onPress={() => router.push("/tools")}
        />
      </View>
    </ScreenShell>
  );
}
