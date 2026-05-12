import colors from "@/constants/colors";
import { usePreferences } from "@/contexts/PreferencesContext";

export function useColors() {
  const { resolvedTheme } = usePreferences();
  const palette = resolvedTheme === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius };
}
