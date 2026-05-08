import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EntryModal } from "@/components/EntryModal";
import { NotificationSettingsSheet } from "@/components/NotificationSettingsSheet";
import { SwipeableHabitRow } from "@/components/SwipeableHabitRow";
import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { formatDateLong, todayKey } from "@/lib/date";
import type { Habit, HabitEntry } from "@/types/habit";

export default function TodayScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state, todayPlan, setEntry, removeEntry } = useHabits();

  const [editing, setEditing] = useState<Habit | null>(null);
  const [showNotifSettings, setShowNotifSettings] = useState(false);

  const date = todayKey();
  const habits = useMemo(
    () =>
      todayPlan.habitIds
        .map((id) => state.habits.find((h) => h.id === id))
        .filter((h): h is Habit => !!h),
    [todayPlan.habitIds, state.habits],
  );

  const completed = habits.filter((h) => todayPlan.entries[h.id]?.done).length;
  const total = habits.length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 90;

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
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: c.mutedForeground }]}>
              {formatDateLong(new Date()).toUpperCase()}
            </Text>
            <Text style={[styles.title, { color: c.foreground }]}>Bugün</Text>
          </View>
          <Pressable
            onPress={() => setShowNotifSettings(true)}
            hitSlop={10}
            style={({ pressed }) => [
              styles.headerBtn,
              { backgroundColor: c.muted, borderRadius: 12, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Feather name="bell" size={18} color={c.foreground} />
          </Pressable>
        </View>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: c.card, borderColor: c.border, borderRadius: c.radius },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.summaryNumber, { color: c.foreground }]}>
              {completed}
              <Text style={{ color: c.mutedForeground }}>/{total || 0}</Text>
            </Text>
            <Text style={[styles.summaryLabel, { color: c.mutedForeground }]}>
              {total === 0 ? "Bugün için plan yok" : "Tamamlanan madde"}
            </Text>
          </View>
          <View style={styles.percentBox}>
            <Text style={[styles.percent, { color: c.primary }]}>{pct}%</Text>
            <View style={[styles.progressTrack, { backgroundColor: c.muted }]}>
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: c.primary, width: `${pct}%` },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Swipe hint — only on native */}
        {total > 0 && Platform.OS !== "web" ? (
          <View style={styles.swipeHint}>
            <Feather name="chevrons-right" size={13} color={c.mutedForeground} />
            <Text style={[styles.swipeHintText, { color: c.mutedForeground }]}>
              Hızlı tamamlamak için sağa kaydır
            </Text>
          </View>
        ) : null}

        {total === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: c.border, borderRadius: c.radius },
            ]}
          >
            <Feather name="sunrise" size={28} color={c.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>
              Güne başlamak için maddelerini seç
            </Text>
            <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
              Planla sekmesinden bugün odaklanmak istediğin maddeleri seç ya da
              yeni madde ekle.
            </Text>
            <Pressable
              onPress={() => router.push("/plan")}
              style={({ pressed }) => [
                styles.primaryCta,
                {
                  backgroundColor: c.primary,
                  borderRadius: c.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[styles.primaryCtaText, { color: c.primaryForeground }]}>
                Günü planla
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 10, marginTop: 16 }}>
            {habits.map((h) => (
              <SwipeableHabitRow
                key={h.id}
                habit={h}
                entry={todayPlan.entries[h.id]}
                onToggle={() => {
                  const cur = todayPlan.entries[h.id];
                  setEntry(date, h.id, { ...(cur ?? {}), done: !cur?.done });
                }}
                onPress={() => setEditing(h)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <EntryModal
        visible={!!editing}
        habit={editing}
        initial={editing ? todayPlan.entries[editing.id] : undefined}
        onClose={() => setEditing(null)}
        onSave={(entry: HabitEntry) => {
          if (editing) setEntry(date, editing.id, entry);
          setEditing(null);
        }}
        onDelete={
          editing && todayPlan.entries[editing.id]
            ? () => {
                if (editing) removeEntry(date, editing.id);
                setEditing(null);
              }
            : undefined
        }
      />
      <NotificationSettingsSheet
        visible={showNotifSettings}
        onClose={() => setShowNotifSettings(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 0,
    gap: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },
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
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 16,
  },
  summaryNumber: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
  },
  summaryLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
  },
  percentBox: { width: 110, alignItems: "flex-end", gap: 6 },
  percent: { fontSize: 16, fontFamily: "Inter_700Bold" },
  progressTrack: {
    height: 6,
    width: "100%",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%" },
  swipeHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    marginBottom: -4,
  },
  swipeHintText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  emptyCard: {
    marginTop: 24,
    padding: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  primaryCta: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 8,
  },
  primaryCtaText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
