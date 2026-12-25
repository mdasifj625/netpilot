import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";
import * as Location from "expo-location";

interface AppPermissionsContextValue {
  permissionGranted: boolean | null;
  checkPermissions: () => Promise<boolean>;
  requestPermissions: () => Promise<boolean>;
}

const AppPermissionsContext = createContext<AppPermissionsContextValue>({
  permissionGranted: null,
  checkPermissions: async () => false,
  requestPermissions: async () => false,
});

export function AppPermissionsProvider({ children }: { children: React.ReactNode }) {
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(Platform.OS === "web" ? true : null);

  const checkPermissions = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === "web") {
      setPermissionGranted(true);
      return true;
    }
    try {
      const loc = await Location.getForegroundPermissionsAsync();
      let ok = loc.status === "granted" && (Platform.OS !== "android" || loc.android?.accuracy === "fine");
      if (Platform.OS === "android") {
        const phoneState = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE);
        ok = ok && phoneState;
      }
      setPermissionGranted(ok);
      return ok;
    } catch {
      setPermissionGranted(false);
      return false;
    }
  }, []);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === "web") {
      setPermissionGranted(true);
      return true;
    }
    try {
      if (Platform.OS === "android") {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE);
      }
      const loc = await Location.requestForegroundPermissionsAsync();
      let ok = loc.status === "granted" && (Platform.OS !== "android" || loc.android?.accuracy === "fine");
      if (Platform.OS === "android") {
        const phoneState = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE);
        ok = ok && phoneState;
      }
      setPermissionGranted(ok);

      if (!ok) {
        if (loc.status === "granted") {
          Alert.alert(
            "Precise Location Required",
            "You enabled 'Approximate Location'. To read Wi-Fi bands and cell tower metrics, NetPilot requires 'Precise Location' in app settings.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() },
            ]
          );
        } else {
          Alert.alert(
            "Permission Required",
            "Location and Phone State permissions are required to read Wi-Fi networks and cellular radio metrics. Your data stays on-device."
          );
        }
      }
      return ok;
    } catch (e) {
      console.warn("Failed to request permissions:", e);
      setPermissionGranted(false);
      return false;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (Platform.OS === "web") return;
      const ok = await checkPermissions();
      if (!mounted || ok) return;
      const loc = await Location.getForegroundPermissionsAsync();
      if (loc.status === "undetermined" || (loc.status === "denied" && loc.canAskAgain)) {
        await requestPermissions();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [checkPermissions, requestPermissions]);

  return (
    <AppPermissionsContext.Provider value={{ permissionGranted, checkPermissions, requestPermissions }}>
      {children}
    </AppPermissionsContext.Provider>
  );
}

export function useAppPermissions() {
  return useContext(AppPermissionsContext);
}
