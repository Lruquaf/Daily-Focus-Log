import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { entrySummary } from "@/components/HabitRow";
import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { todayKey } from "@/lib/date";
import type { Habit } from "@/types/habit";

const MONTHS = [
  "Ocak","Şubat","Mart","Nisan","Mayıs","Haziran",
  "Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık",
];
const DAYS = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];

function formatDateTitle(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

interface Props {
  visible: boolean;
  dateKey: string | null;
  onClose: () => void;
}

export function DayDetailSheet({ visible, dateKey, onClose }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state, getPlan, skipDay } = useHabits();

  if (!dateKey) return null;

  const today = todayKey();
  const isPast = dateKey < today;

  const plan = getPlan(dateKey);
  const habits = plan.habitIds
    .map((id) => state.habits.find((h) => h.id === id))
    .filter((h): h is Habit => !!h);

  const completed = habits.filter((h) => plan.entries[h.id]?.done).length;
  const total = habits.length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  const isSkipped = !!plan.skipped;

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
              paddingBottom: Math.max(insets.bottom, 16) + 16,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          <View style={styles.handle} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 }}
          >
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.dateTitle, { color: c.foreground }]}>
                  {formatDateTitle(dateKey)}
                </Text>
                {total > 0 && !isSkipped && (
                  <Text style={[styles.dateSub, { color: c.mutedForeground }]}>
                    {completed}/{total} tamamlandı · %{pct}
                  </Text>
                )}
              </View>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}
              >
                <Feather name="x" size={18} color={c.mutedForeground} />
              </Pressable>
            </View>

            {/* Skipped banner */}
            {isSkipped && (
              <View style={[styles.skippedBanner, { backgroundColor: c.muted, borderRadius: c.radius - 4 }]}>
                <Feather name="moon" size={16} color={c.mutedForeground} />
                <Text style={[styles.skippedText, { color: c.mutedForeground }]}>
                  Bu gün izin/atlama olarak işaretlendi
                </Text>
              </View>
            )}

            {/* Progress bar — only when there's a plan and not skipped */}
            {total > 0 && !isSkipped && (
              <View style={[styles.progressTrack, { backgroundColor: c.muted, marginBottom: 20 }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor:
                        pct === 100 ? c.success : pct >= 50 ? c.primary : c.accent,
                      width: `${pct}%`,
                    },
                  ]}
                />
              </View>
            )}

            {/* Main content */}
            {total === 0 && !isSkipped ? (
              <View style={[styles.emptyState, { borderColor: c.border }]}>
                <Feather name="calendar" size={28} color={c.mutedForeground} />
                <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                  Bu gün için plan oluşturulmamış
                </Text>
              </View>
            ) : !isSkipped ? (
              <View style={{ gap: 10 }}>
                {habits.map((habit) => {
                  const entry = plan.entries[habit.id];
                  const done = !!entry?.done;
                  const summary = entrySummary(habit, entry);

                  return (
                    <View
                      key={habit.id}
                      style={[
                        styles.habitRow,
                        {
                          backgroundColor: c.card,
                          borderColor: done ? habit.color + "40" : c.border,
                          borderRadius: c.radius,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: habit.color + "1A" },
                        ]}
                      >
                        <Feather name={habit.icon as any} size={20} color={habit.color} />
                      </View>

                      <View style={styles.habitBody}>
                        <Text
                          style={[
                            styles.habitTitle,
                            {
                              color: c.foreground,
                              textDecorationLine: done ? "line-through" : "none",
                              opacity: done ? 0.65 : 1,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {habit.title}
                        </Text>
                        {summary ? (
                          <Text style={[styles.habitSummary, { color: c.mutedForeground }]} numberOfLines={2}>
                            {summary}
                          </Text>
                        ) : (
                          <Text style={[styles.habitSummary, { color: c.mutedForeground }]}>
                            {done ? "Tamamlandı" : "Kayıt girilmemiş"}
                          </Text>
                        )}
                      </View>

                      <View
                        style={[
                          styles.checkIndicator,
                          {
                            borderColor: done ? habit.color : c.border,
                            backgroundColor: done ? habit.color : "transparent",
                          },
                        ]}
                      >
                        {done ? <Feather name="check" size={14} color="#fff" /> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Skip / unskip button — only for past days */}
            {isPast && (
              <Pressable
                onPress={() => skipDay(dateKey, !isSkipped)}
                style={({ pressed }) => [
                  styles.skipBtn,
                  {
                    backgroundColor: isSkipped ? c.primary + "15" : c.muted,
                    borderColor: isSkipped ? c.primary + "40" : c.border,
                    borderRadius: c.radius,
                    opacity: pressed ? 0.75 : 1,
                    marginTop: total > 0 ? 16 : 0,
                  },
                ]}
              >
                <Feather
                  name={isSkipped ? "refresh-cw" : "moon"}
                  size={15}
                  color={isSkipped ? c.primary : c.mutedForeground}
                />
                <Text
                  style={[
                    styles.skipBtnText,
                    { color: isSkipped ? c.primary : c.mutedForeground },
                  ]}
                >
                  {isSkipped ? "İzin İşaretini Kaldır" : "İzin / Atlama Olarak İşaretle"}
                </Text>
              </Pressable>
            )}
          </ScrollView>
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
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 8,
  },
  dateTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  dateSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 3 },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  skippedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    marginBottom: 16,
  },
  skippedText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 16,
  },
  progressFill: { height: "100%" },
  emptyState: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  habitRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  habitBody: { flex: 1, gap: 2 },
  habitTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  habitSummary: { fontSize: 12, fontFamily: "Inter_400Regular" },
  checkIndicator: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  skipBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderWidth: 1,
    marginTop: 16,
  },
  skipBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
