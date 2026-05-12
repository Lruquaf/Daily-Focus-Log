export type ThemePreference = "system" | "light" | "dark";

export interface AppPreferences {
  theme: ThemePreference;
  hapticsEnabled: boolean;
}

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  theme: "system",
  hapticsEnabled: true,
};
