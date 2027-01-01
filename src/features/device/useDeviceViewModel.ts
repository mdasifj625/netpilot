import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import {
  readBatterySnapshot,
  readDeviceSnapshot,
  type NativeBatterySnapshot,
  type NativeDeviceSnapshot,
} from "../../infrastructure/native/deviceDiagnostics";
import { copyToClipboard } from "../../../modules/network-intent";
import type { NativeResult } from "../../shared/result";

export function useDeviceViewModel() {
  const [deviceResult, setDeviceResult] = useState<NativeResult<NativeDeviceSnapshot> | null>(null);
  const [batteryResult, setBatteryResult] = useState<NativeResult<NativeBatterySnapshot> | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSnapshots = useCallback(() => {
    setDeviceResult(readDeviceSnapshot());
    setBatteryResult(readBatterySnapshot());
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSnapshots();
    }, [loadSnapshots])
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    try {
      loadSnapshots();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadSnapshots]);

  const handleCopy = useCallback((label: string, value: string) => {
    if (copyToClipboard(value)) {
      Alert.alert("Copied", `${label}: ${value}`);
    }
  }, []);

  return {
    deviceResult,
    batteryResult,
    isRefreshing,
    handleRefresh,
    handleCopy,
  };
}
