import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as SystemUI from "expo-system-ui";
import { useColorScheme } from "react-native";

import colors from "@/constants/colors";
import {
  loadAppPreferences,
  saveAppPreferences,
} from "@/lib/preferences";
import {
  DEFAULT_APP_PREFERENCES,
  type AppPreferences,
  type ThemePreference,
} from "@/types/preferences";

type ResolvedTheme = "light" | "dark";

interface PreferencesContextValue {
  preferences: AppPreferences;
  resolvedTheme: ResolvedTheme;
  ready: boolean;
  setThemePreference: (theme: ThemePreference) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences>(
    DEFAULT_APP_PREFERENCES,
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadAppPreferences().then((nextPreferences) => {
      if (cancelled) return;
      setPreferences(nextPreferences);
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedTheme: ResolvedTheme =
    preferences.theme === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : preferences.theme;

  useEffect(() => {
    if (!ready) return;
    saveAppPreferences(preferences).catch(() => {});
  }, [preferences, ready]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors[resolvedTheme].background).catch(
      () => {},
    );
  }, [resolvedTheme]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      resolvedTheme,
      ready,
      setThemePreference(theme) {
        setPreferences((current) => ({ ...current, theme }));
      },
      setHapticsEnabled(enabled) {
        setPreferences((current) => ({ ...current, hapticsEnabled: enabled }));
      },
      updatePreferences(patch) {
        setPreferences((current) => ({ ...current, ...patch }));
      },
    }),
    [preferences, ready, resolvedTheme],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return context;
}
