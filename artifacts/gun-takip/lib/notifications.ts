import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export interface NotificationSettings {
  morningEnabled: boolean;
  morningHour: number;
  morningMinute: number;
  eveningEnabled: boolean;
  eveningHour: number;
  eveningMinute: number;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  morningEnabled: false,
  morningHour: 6,
  morningMinute: 0,
  eveningEnabled: false,
  eveningHour: 21,
  eveningMinute: 0,
};

const STORAGE_KEY = "@gun-takip/notifications";

export async function loadNotificationSettings(): Promise<NotificationSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_NOTIFICATION_SETTINGS };
}

export async function saveNotificationSettings(
  settings: NotificationSettings,
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const Notifications = await import("expo-notifications");
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === "granted") return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

export async function applyNotificationSchedule(
  settings: NotificationSettings,
): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    const Notifications = await import("expo-notifications");

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.morningEnabled && !settings.eveningEnabled) return;

    const granted = await requestNotificationPermissions();
    if (!granted) return;

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    if (settings.morningEnabled) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Günaydın! 🌅",
          body: "Bugününü planlamak için Gün Takip'i aç.",
        },
        trigger: {
          hour: settings.morningHour,
          minute: settings.morningMinute,
          repeats: true,
        } as any,
      });
    }

    if (settings.eveningEnabled) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Günü Sonlandır 🌙",
          body: "Bugünkü alışkanlıklarını tamamladın mı? Kayıtlarını gir.",
        },
        trigger: {
          hour: settings.eveningHour,
          minute: settings.eveningMinute,
          repeats: true,
        } as any,
      });
    }
  } catch {
    /* ignore — runs on native only */
  }
}
