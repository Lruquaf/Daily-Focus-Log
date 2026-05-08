import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  type NotificationSettings,
  DEFAULT_NOTIFICATION_SETTINGS,
  applyNotificationSchedule,
  loadNotificationSettings,
  requestNotificationPermissions,
  saveNotificationSettings,
} from "@/lib/notifications";
import { useColors } from "@/hooks/useColors";

interface Props {
  visible: boolean;
  onClose: () => void;
}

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
  onToggle: (v: boolean) => void;
  onHourChange: (h: number) => void;
  onMinuteChange: (m: number) => void;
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
    <View style={[timeStyles.row, { backgroundColor: c.card, borderColor: c.border, borderRadius: c.radius }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[timeStyles.label, { color: c.foreground }]}>{label}</Text>
        {!enabled && (
          <Text style={[timeStyles.sub, { color: c.mutedForeground }]}>Kapalı</Text>
        )}
      </View>

      {enabled && (
        <View style={timeStyles.picker}>
          {/* Hour */}
          <Pressable onPress={() => cycleHour(-1)} hitSlop={8} style={({ pressed }) => [timeStyles.arrow, { opacity: pressed ? 0.5 : 1 }]}>
            <Feather name="chevron-left" size={18} color={c.foreground} />
          </Pressable>
          <Text style={[timeStyles.timeDisplay, { color: c.foreground }]}>
            {pad(hour)}
          </Text>
          <Pressable onPress={() => cycleHour(1)} hitSlop={8} style={({ pressed }) => [timeStyles.arrow, { opacity: pressed ? 0.5 : 1 }]}>
            <Feather name="chevron-right" size={18} color={c.foreground} />
          </Pressable>

          <Text style={[timeStyles.colon, { color: c.mutedForeground }]}>:</Text>

          {/* Minute */}
          <Pressable onPress={() => cycleMinute(-1)} hitSlop={8} style={({ pressed }) => [timeStyles.arrow, { opacity: pressed ? 0.5 : 1 }]}>
            <Feather name="chevron-left" size={18} color={c.foreground} />
          </Pressable>
          <Text style={[timeStyles.timeDisplay, { color: c.foreground }]}>
            {pad(minute)}
          </Text>
          <Pressable onPress={() => cycleMinute(1)} hitSlop={8} style={({ pressed }) => [timeStyles.arrow, { opacity: pressed ? 0.5 : 1 }]}>
            <Feather name="chevron-right" size={18} color={c.foreground} />
          </Pressable>
        </View>
      )}

      <Switch
        value={enabled}
        onValueChange={onToggle}
        trackColor={{ false: "#ccc", true: c.primary + "90" }}
        thumbColor={enabled ? c.primary : "#f4f3f4"}
      />
    </View>
  );
}

export function NotificationSettingsSheet({ visible, onClose }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();

  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!visible) return;
    loadNotificationSettings().then((s) => {
      setSettings(s);
      setLoading(false);
    });
  }, [visible]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveNotificationSettings(settings);
      await applyNotificationSchedule(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  function update(patch: Partial<NotificationSettings>) {
    setSettings((s) => ({ ...s, ...patch }));
  }

  const sheetPb = Math.max(insets.bottom, 16) + 16;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropPress} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: c.background,
              paddingBottom: sheetPb,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          <View style={styles.handle} />

          <View style={styles.header}>
            <Feather name="bell" size={18} color={c.primary} />
            <Text style={[styles.title, { color: c.foreground }]}>Bildirimler</Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}
            >
              <Feather name="x" size={18} color={c.mutedForeground} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color={c.primary} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              {Platform.OS === "web" && (
                <View style={[styles.webNote, { backgroundColor: c.accent + "15", borderRadius: c.radius - 4 }]}>
                  <Feather name="smartphone" size={14} color={c.accent} />
                  <Text style={[styles.webNoteText, { color: c.accent }]}>
                    Bildirimler yalnızca mobil cihazda (iOS / Android) çalışır. Ayarları burada kaydedebilirsin.
                  </Text>
                </View>
              )}

              <Text style={[styles.sectionLabel, { color: c.mutedForeground }]}>
                SABAH BİLDİRİMİ
              </Text>
              <TimeRow
                label="Günü Planla"
                enabled={settings.morningEnabled}
                hour={settings.morningHour}
                minute={settings.morningMinute}
                onToggle={(v) => update({ morningEnabled: v })}
                onHourChange={(h) => update({ morningHour: h })}
                onMinuteChange={(m) => update({ morningMinute: m })}
              />
              <Text style={[styles.hint, { color: c.mutedForeground }]}>
                "Günaydın! Bugününü planlamak için Gün Takip'i aç."
              </Text>

              <Text style={[styles.sectionLabel, { color: c.mutedForeground, marginTop: 20 }]}>
                AKŞAM BİLDİRİMİ
              </Text>
              <TimeRow
                label="Günü Sonlandır"
                enabled={settings.eveningEnabled}
                hour={settings.eveningHour}
                minute={settings.eveningMinute}
                onToggle={(v) => update({ eveningEnabled: v })}
                onHourChange={(h) => update({ eveningHour: h })}
                onMinuteChange={(m) => update({ eveningMinute: m })}
              />
              <Text style={[styles.hint, { color: c.mutedForeground }]}>
                "Günü Sonlandır. Bugünkü alışkanlıklarını tamamladın mı?"
              </Text>

              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={({ pressed }) => [
                  styles.saveBtn,
                  { backgroundColor: saved ? c.success : c.primary, borderRadius: c.radius, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                {saving ? (
                  <ActivityIndicator color={c.primaryForeground} />
                ) : (
                  <View style={styles.saveBtnInner}>
                    <Feather name={saved ? "check" : "save"} size={16} color={c.primaryForeground} />
                    <Text style={[styles.saveBtnText, { color: c.primaryForeground }]}>
                      {saved ? "Kaydedildi" : "Kaydet ve Uygula"}
                    </Text>
                  </View>
                )}
              </Pressable>

              <View style={[styles.infoBox, { backgroundColor: c.muted, borderRadius: c.radius - 4 }]}>
                <Feather name="info" size={14} color={c.mutedForeground} />
                <Text style={[styles.infoText, { color: c.mutedForeground }]}>
                  Dakika seçenekleri: 00, 15, 30, 45. {"<"} {">"} butonlarıyla değiştir.
                </Text>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  backdropPress: { ...StyleSheet.absoluteFillObject },
  sheet: { maxHeight: "85%", paddingTop: 8 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#9CA3AF",
    alignSelf: "center",
    marginBottom: 12,
    opacity: 0.4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 4,
    gap: 8,
  },
  title: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold" },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingBox: {
    paddingVertical: 60,
    alignItems: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 10,
  },
  webNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
  },
  webNoteText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  hint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
    lineHeight: 16,
    marginTop: -4,
  },
  saveBtn: {
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
  },
  saveBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});

const timeStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  picker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  arrow: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  timeDisplay: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    minWidth: 28,
    textAlign: "center",
  },
  colon: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginHorizontal: 2,
  },
});
