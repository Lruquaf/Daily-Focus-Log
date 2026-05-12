import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  DEFAULT_APP_PREFERENCES,
  type AppPreferences,
} from "@/types/preferences";

const STORAGE_KEY = "@gun-takip/preferences";

export async function loadAppPreferences(): Promise<AppPreferences> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_APP_PREFERENCES, ...JSON.parse(raw) };
    }
  } catch {
    /* ignore */
  }

  return { ...DEFAULT_APP_PREFERENCES };
}

export async function saveAppPreferences(
  preferences: AppPreferences,
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}
