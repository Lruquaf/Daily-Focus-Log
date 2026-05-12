import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import { usePreferences } from "@/contexts/PreferencesContext";

export function useHaptics() {
  const {
    preferences: { hapticsEnabled },
  } = usePreferences();

  function canRun() {
    return hapticsEnabled && Platform.OS !== "web";
  }

  return {
    selection() {
      if (!canRun()) return;
      Haptics.selectionAsync().catch(() => {});
    },
    impactLight() {
      if (!canRun()) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    },
    impactMedium() {
      if (!canRun()) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    },
  };
}
