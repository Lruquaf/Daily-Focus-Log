import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DataManagementSheet } from "@/components/DataManagementSheet";
import { useHabits } from "@/contexts/HabitContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useColors } from "@/hooks/useColors";
import {
  type NotificationSettings,
  DEFAULT_NOTIFICATION_SETTINGS,
  applyNotificationSchedule,
  loadNotificationSettings,
  saveNotificationSettings,
} from "@/lib/notifications";
import type { ThemePreference } from "@/types/preferences";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

const MINUTE_OPTIONS = [0, 15, 30, 45];

function TimeRow({
  label,
  enabled,
  hour,
  minute,
  onToggle,
  onHourChange,
  onMinuteChange,
}: {
  label: string;
  enabled: boolean;
  hour: number;
  minute: number;
  onToggle: (value: boolean) => void;
  onHourChange: (value: number) => void;
  onMinuteChange: (value: number) => void;
}) {
  const c = useColors();

  function cycleHour(dir: 1 | -1) {
    onHourChange((hour + dir + 24) % 24);
  }

  function cycleMinute(dir: 1 | -1) {
    const idx = MINUTE_OPTIONS.indexOf(minute);
    const next = (idx + dir + MINUTE_OPTIONS.length) % MINUTE_OPTIONS.length;
    onMinuteChange(MINUTE_OPTIONS[next]);
  }

  return (
    <View
      style={[
        styles.settingCard,
        styles.timeRow,
        {
          backgroundColor: c.card,
          borderColor: c.border,
          borderRadius: c.radius,
        },
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.settingTitle, { color: c.foreground }]}>
          {label}
        </Text>
        <Text style={[styles.settingHint, { color: c.mutedForeground }]}>
          {enabled ? `${pad(hour)}:${pad(minute)}` : "Kapalı"}
        </Text>
      </View>

      {enabled ? (
        <View style={styles.timePicker}>
          <Pressable
            onPress={() => cycleHour(-1)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.timeArrow,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Feather name="chevron-left" size={18} color={c.foreground} />
          </Pressable>
          <Text style={[styles.timeText, { color: c.foreground }]}>
            {pad(hour)}
          </Text>
          <Pressable
            onPress={() => cycleHour(1)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.timeArrow,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Feather name="chevron-right" size={18} color={c.foreground} />
          </Pressable>

          <Text style={[styles.timeColon, { color: c.mutedForeground }]}>
            :
          </Text>

          <Pressable
            onPress={() => cycleMinute(-1)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.timeArrow,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Feather name="chevron-left" size={18} color={c.foreground} />
          </Pressable>
          <Text style={[styles.timeText, { color: c.foreground }]}>
            {pad(minute)}
          </Text>
          <Pressable
            onPress={() => cycleMinute(1)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.timeArrow,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Feather name="chevron-right" size={18} color={c.foreground} />
          </Pressable>
        </View>
      ) : null}

      <Switch
        value={enabled}
        onValueChange={onToggle}
        trackColor={{ false: "#CFC7BA", true: c.primary + "90" }}
        thumbColor={enabled ? c.primary : "#F5F5F4"}
      />
    </View>
  );
}

function ThemeOption({
  icon,
  label,
  description,
  active,
  onPress,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  description: string;
  active: boolean;
  onPress: () => void;
}) {
  const c = useColors();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.themeOption,
        {
          backgroundColor: active ? c.primary + "16" : c.card,
          borderColor: active ? c.primary : c.border,
          borderRadius: c.radius,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.themeIcon,
          {
            backgroundColor: active ? c.primary : c.muted,
          },
        ]}
      >
        <Feather
          name={icon}
          size={16}
          color={active ? c.primaryForeground : c.mutedForeground}
        />
      </View>
      <Text style={[styles.themeLabel, { color: c.foreground }]}>{label}</Text>
      <Text style={[styles.themeDescription, { color: c.mutedForeground }]}>
        {description}
      </Text>
    </Pressable>
  );
}

function SwitchRow({
  icon,
  title,
  description,
  value,
  onValueChange,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const c = useColors();

  return (
    <View
      style={[
        styles.settingCard,
        styles.switchRow,
        {
          backgroundColor: c.card,
          borderColor: c.border,
          borderRadius: c.radius,
        },
      ]}
    >
      <View style={[styles.leadingIcon, { backgroundColor: c.muted }]}>
        <Feather name={icon} size={16} color={c.mutedForeground} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.settingTitle, { color: c.foreground }]}>
          {title}
        </Text>
        <Text style={[styles.settingHint, { color: c.mutedForeground }]}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#CFC7BA", true: c.primary + "90" }}
        thumbColor={value ? c.primary : "#F5F5F4"}
      />
    </View>
  );
}

export default function PreferencesScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { preferences, resolvedTheme, setThemePreference, setHapticsEnabled } =
    usePreferences();
  const { state, profiles, activeProfileId } = useHabits();

  const [showDataSheet, setShowDataSheet] = useState(false);
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savedNotifications, setSavedNotifications] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadNotificationSettings().then((settings) => {
      if (cancelled) return;
      setNotificationSettings(settings);
      setLoadingNotifications(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const activeProfile = useMemo(
    () => profiles.find((profile) => profile.id === activeProfileId),
    [profiles, activeProfileId],
  );

  const profileStats = useMemo(() => {
    const habits = state.habits.filter((habit) => !habit.archived).length;
    const days = Object.values(state.plans).filter(
      (plan) => plan.habitIds.length > 0,
    ).length;

    return { habits, days };
  }, [state.habits, state.plans]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 90;

  function updateNotificationSettings(patch: Partial<NotificationSettings>) {
    setNotificationSettings((current) => ({ ...current, ...patch }));
  }

  async function handleSaveNotifications() {
    setSavingNotifications(true);

    try {
      await saveNotificationSettings(notificationSettings);
      await applyNotificationSchedule(notificationSettings);
      setSavedNotifications(true);
      setTimeout(() => setSavedNotifications(false), 1800);
    } finally {
      setSavingNotifications(false);
    }
  }

  const themeDescriptions: Record<ThemePreference, string> = {
    system: `Sisteme uy (${resolvedTheme === "dark" ? "şu an koyu" : "şu an açık"})`,
    light: "Açık tema",
    dark: "Koyu tema",
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: topPad + 8,
          paddingBottom: bottomPad,
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, { color: c.mutedForeground }]}>
          TERCİHLER
        </Text>
        <Text style={[styles.title, { color: c.foreground }]}>Ayarlar</Text>

        <Text style={[styles.sectionLabel, { color: c.mutedForeground }]}>
          GÖRÜNÜM
        </Text>
        <View style={styles.themeGrid}>
          <ThemeOption
            icon="monitor"
            label="Sistem"
            description={themeDescriptions.system}
            active={preferences.theme === "system"}
            onPress={() => setThemePreference("system")}
          />
          <ThemeOption
            icon="sun"
            label="Açık"
            description={themeDescriptions.light}
            active={preferences.theme === "light"}
            onPress={() => setThemePreference("light")}
          />
          <ThemeOption
            icon="moon"
            label="Koyu"
            description={themeDescriptions.dark}
            active={preferences.theme === "dark"}
            onPress={() => setThemePreference("dark")}
          />
        </View>

        <Text
          style={[
            styles.sectionLabel,
            { color: c.mutedForeground, marginTop: 24 },
          ]}
        >
          BİLDİRİMLER
        </Text>
        {loadingNotifications ? (
          <View
            style={[
              styles.settingCard,
              styles.loadingCard,
              {
                backgroundColor: c.card,
                borderColor: c.border,
                borderRadius: c.radius,
              },
            ]}
          >
            <ActivityIndicator color={c.primary} />
          </View>
        ) : (
          <>
            {Platform.OS === "web" ? (
              <View
                style={[
                  styles.inlineNote,
                  {
                    backgroundColor: c.accent + "16",
                    borderRadius: c.radius,
                  },
                ]}
              >
                <Feather name="monitor" size={15} color={c.accent} />
                <Text style={[styles.inlineNoteText, { color: c.accent }]}>
                  Bildirimler yalnızca iOS ve Android cihazlarda çalışır.
                  Ayarlarını yine de burada kaydedebilirsin.
                </Text>
              </View>
            ) : null}

            <TimeRow
              label="Sabah bildirimi"
              enabled={notificationSettings.morningEnabled}
              hour={notificationSettings.morningHour}
              minute={notificationSettings.morningMinute}
              onToggle={(value) =>
                updateNotificationSettings({ morningEnabled: value })
              }
              onHourChange={(value) =>
                updateNotificationSettings({ morningHour: value })
              }
              onMinuteChange={(value) =>
                updateNotificationSettings({ morningMinute: value })
              }
            />
            <Text style={[styles.helperText, { color: c.mutedForeground }]}>
              Günün başında planı açman için hatırlatma gönderir.
            </Text>

            <TimeRow
              label="Akşam bildirimi"
              enabled={notificationSettings.eveningEnabled}
              hour={notificationSettings.eveningHour}
              minute={notificationSettings.eveningMinute}
              onToggle={(value) =>
                updateNotificationSettings({ eveningEnabled: value })
              }
              onHourChange={(value) =>
                updateNotificationSettings({ eveningHour: value })
              }
              onMinuteChange={(value) =>
                updateNotificationSettings({ eveningMinute: value })
              }
            />
            <Text style={[styles.helperText, { color: c.mutedForeground }]}>
              Gün kapanırken kayıtlarını tamamlamanı hatırlatır.
            </Text>

            <Pressable
              onPress={handleSaveNotifications}
              disabled={savingNotifications}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: savedNotifications ? c.success : c.primary,
                  borderRadius: c.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              {savingNotifications ? (
                <ActivityIndicator color={c.primaryForeground} />
              ) : (
                <View style={styles.primaryButtonInner}>
                  <Feather
                    name={savedNotifications ? "check" : "bell"}
                    size={16}
                    color={c.primaryForeground}
                  />
                  <Text
                    style={[
                      styles.primaryButtonText,
                      { color: c.primaryForeground },
                    ]}
                  >
                    {savedNotifications ? "Kaydedildi" : "Kaydet ve uygula"}
                  </Text>
                </View>
              )}
            </Pressable>
          </>
        )}

        <Text
          style={[
            styles.sectionLabel,
            { color: c.mutedForeground, marginTop: 24 },
          ]}
        >
          DENEYİM
        </Text>
        <SwitchRow
          icon="smartphone"
          title="Titreşim geri bildirimi"
          description="Seçme, sürükleme ve tamamlama anlarında hafif titreşim kullan."
          value={preferences.hapticsEnabled}
          onValueChange={setHapticsEnabled}
        />

        <Text
          style={[
            styles.sectionLabel,
            { color: c.mutedForeground, marginTop: 24 },
          ]}
        >
          VERİ VE PROFİL
        </Text>
        <Pressable
          onPress={() => setShowDataSheet(true)}
          style={({ pressed }) => [
            styles.settingCard,
            styles.profileCard,
            {
              backgroundColor: c.card,
              borderColor: c.border,
              borderRadius: c.radius,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View style={[styles.leadingIcon, { backgroundColor: c.primary + "16" }]}>
            <Feather name="database" size={16} color={c.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.settingTitle, { color: c.foreground }]}>
              {activeProfile?.name ?? "Aktif profil"}
            </Text>
            <Text style={[styles.settingHint, { color: c.mutedForeground }]}>
              {profileStats.habits} alışkanlık · {profileStats.days} kayıtlı gün
            </Text>
          </View>
          <Feather name="chevron-right" size={18} color={c.mutedForeground} />
        </Pressable>

        <View
          style={[
            styles.footerCard,
            {
              backgroundColor: c.muted,
              borderRadius: c.radius,
            },
          ]}
        >
          <Text style={[styles.footerTitle, { color: c.foreground }]}>
            Mevcut görünüm
          </Text>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            Tema:{" "}
            {preferences.theme === "system"
              ? `Sistem (${resolvedTheme === "dark" ? "koyu" : "açık"})`
              : preferences.theme === "dark"
                ? "Koyu"
                : "Açık"}
          </Text>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            Bildirim aralıkları: 15 dakikalık adımlarla ayarlanır.
          </Text>
        </View>
      </ScrollView>

      <DataManagementSheet
        visible={showDataSheet}
        onClose={() => setShowDataSheet(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  eyebrow: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 10,
  },
  themeGrid: {
    flexDirection: "row",
    gap: 10,
  },
  themeOption: {
    flex: 1,
    minHeight: 140,
    padding: 14,
    borderWidth: 1,
    gap: 10,
  },
  themeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  themeLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  themeDescription: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  settingCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  loadingCard: {
    paddingVertical: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  leadingIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  settingTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  settingHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  helperText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 10,
    marginHorizontal: 4,
  },
  inlineNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    marginBottom: 10,
  },
  inlineNoteText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  timePicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  timeArrow: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  timeText: {
    minWidth: 24,
    textAlign: "center",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  timeColon: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginHorizontal: 2,
  },
  primaryButton: {
    marginTop: 6,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  footerCard: {
    marginTop: 24,
    padding: 16,
    gap: 4,
  },
  footerTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  footerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});
