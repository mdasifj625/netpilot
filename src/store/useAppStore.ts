import { create } from "zustand";
import { persist, StateStorage, createJSONStorage } from "zustand/middleware";
import { Platform } from "react-native";
import { createMMKV } from "react-native-mmkv";
import type { MotionMode, SpeedUnit } from "../utils/motionMath";

export type { MotionMode, SpeedUnit };

class WebMMKV {
  private memoryStore: Record<string, string> = {};

  set(key: string, value: string | number | boolean | Uint8Array) {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(key, String(value));
    } else {
      this.memoryStore[key] = String(value);
    }
  }

  getString(key: string): string | undefined {
    if (typeof window !== "undefined" && window.localStorage) {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : undefined;
    }
    return this.memoryStore[key];
  }

  remove(key: string) {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(key);
    } else {
      delete this.memoryStore[key];
    }
  }
}

export const appStorage = Platform.OS === "web" ? new WebMMKV() : createMMKV({ id: "netpilot-settings" });

const zustandStorage: StateStorage = {
  setItem: (name, value) => {
    appStorage.set(name, value);
  },
  getItem: (name) => appStorage.getString(name) ?? null,
  removeItem: (name) => {
    appStorage.remove(name);
  },
};

export interface AppSettings {
  pollingIntervalMs: number;
  enableHaptics: boolean;
  enableIspLookup: boolean;
  customPingTarget: string;
  customDownloadUrl: string;
  customUploadUrl: string;
  selectedServerId: string;
  isMultiConnection: boolean;
  speedUnit: SpeedUnit;
  defaultMotionMode: MotionMode;
  motionAutoPause: boolean;
  motionKeepAwake: boolean;
  motionBackgroundTracking: boolean;
}

interface AppStore {
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

export const DEFAULT_SETTINGS: AppSettings = {
  pollingIntervalMs: 5000,
  enableHaptics: true,
  enableIspLookup: false,
  customPingTarget: "1.1.1.1",
  customDownloadUrl: "",
  customUploadUrl: "",
  selectedServerId: "cloudflare-auto",
  isMultiConnection: true,
  speedUnit: "kmh",
  defaultMotionMode: "cycle",
  motionAutoPause: true,
  motionKeepAwake: true,
  motionBackgroundTracking: true,
};

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      updateSettings: (newSettings) =>
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: "netpilot-state",
      storage: createJSONStorage(() => zustandStorage),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AppStore> | undefined;
        return {
          ...currentState,
          settings: {
            ...DEFAULT_SETTINGS,
            ...(persisted?.settings ?? {}),
          },
        };
      },
    }
  )
);

export default useAppStore;
