import { Feather } from "@expo/vector-icons";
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

import { DayDetailSheet } from "@/components/DayDetailSheet";
import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { todayKey } from "@/lib/date";

const MONTHS = [
  "Ocak","Şubat","Mart","Nisan","Mayıs","Haziran",
  "Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık",
];

// Week starts on Monday (Turkish convention)
const WEEKDAY_LABELS = ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];

// JS getDay(): 0=Sun,1=Mon,...,6=Sat → convert to Mon-start index
function toMondayIndex(jsDay: number): number {
  return (jsDay + 6) % 7;
}

function buildCalendarDays(year: number, month: number): (string | null)[] {
  const firstDate = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = toMondayIndex(firstDate.getDay());
  const cells: (string | null)[] = [];

  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push(key);
  }
  return cells;
}

function getDayColor(
  hasPlan: boolean,
  pct: number,
  isToday: boolean,
  isFuture: boolean,
  isSkipped: boolean,
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>,
): { bg: string; text: string } {
  if (isFuture) return { bg: "transparent", text: colors.mutedForeground };
  if (isSkipped) return { bg: colors.muted, text: colors.mutedForeground + "AA" };
  if (!hasPlan) return { bg: "transparent", text: colors.mutedForeground };
  if (pct === 100) return { bg: colors.success + "25", text: colors.success };
  if (pct >= 60) return { bg: colors.primary + "20", text: colors.primary };
  if (pct > 0) return { bg: colors.accent + "20", text: colors.accent };
  return { bg: colors.muted, text: colors.mutedForeground };
}

export default function HistoryScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state, getPlan } = useHabits();

  const today = new Date();
  const todayStr = todayKey();

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
    if (isCurrentMonth) return;
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }

  const cells = useMemo(
    () => buildCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();

  // Summary stats for this month
  const monthStats = useMemo(() => {
    let daysWithPlan = 0;
    let daysCompleted = 0;
    let daysSkipped = 0;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const plan = state.plans[key];
      if (plan?.skipped) { daysSkipped++; continue; }
      if (!plan || plan.habitIds.length === 0) continue;
      daysWithPlan++;
      const total = plan.habitIds.length;
      const done = plan.habitIds.filter((id) => plan.entries[id]?.done).length;
      if (done === total) daysCompleted++;
    }
    return { daysWithPlan, daysCompleted, daysSkipped };
  }, [state.plans, viewYear, viewMonth]);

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
        <Text style={[styles.eyebrow, { color: c.mutedForeground }]}>
          GEÇMİŞ
        </Text>
        <Text style={[styles.pageTitle, { color: c.foreground }]}>Takvim</Text>

        {/* Month nav */}
        <View style={styles.monthNav}>
          <Pressable
            onPress={prevMonth}
            hitSlop={10}
            style={({ pressed }) => [
              styles.navBtn,
              { backgroundColor: c.muted, borderRadius: 20, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Feather name="chevron-left" size={20} color={c.foreground} />
          </Pressable>

          <Text style={[styles.monthTitle, { color: c.foreground }]}>
            {MONTHS[viewMonth]} {viewYear}
          </Text>

          <Pressable
            onPress={nextMonth}
            hitSlop={10}
            disabled={isCurrentMonth}
            style={({ pressed }) => [
              styles.navBtn,
              {
                backgroundColor: isCurrentMonth ? "transparent" : c.muted,
                borderRadius: 20,
                opacity: isCurrentMonth ? 0.25 : pressed ? 0.6 : 1,
              },
            ]}
          >
            <Feather name="chevron-right" size={20} color={c.foreground} />
          </Pressable>
        </View>

        {/* Month summary chips */}
        {(monthStats.daysWithPlan > 0 || monthStats.daysSkipped > 0) && (
          <View style={styles.chipsRow}>
            {monthStats.daysWithPlan > 0 && (
              <View style={[styles.chip, { backgroundColor: c.muted }]}>
                <Feather name="calendar" size={13} color={c.mutedForeground} />
                <Text style={[styles.chipText, { color: c.mutedForeground }]}>
                  {monthStats.daysWithPlan} planlı gün
                </Text>
              </View>
            )}
            {monthStats.daysCompleted > 0 && (
              <View style={[styles.chip, { backgroundColor: c.successSoft }]}>
                <Feather name="check-circle" size={13} color={c.success} />
                <Text style={[styles.chipText, { color: c.success }]}>
                  {monthStats.daysCompleted} tam gün
                </Text>
              </View>
            )}
            {monthStats.daysSkipped > 0 && (
              <View style={[styles.chip, { backgroundColor: c.muted }]}>
                <Feather name="moon" size={13} color={c.mutedForeground} />
                <Text style={[styles.chipText, { color: c.mutedForeground }]}>
                  {monthStats.daysSkipped} izin
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Calendar grid */}
        <View style={[styles.calendarCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: c.radius }]}>
          {/* Weekday headers */}
          <View style={styles.weekRow}>
            {WEEKDAY_LABELS.map((label) => (
              <View key={label} style={styles.weekCell}>
                <Text style={[styles.weekLabel, { color: c.mutedForeground }]}>
                  {label}
                </Text>
              </View>
            ))}
          </View>

          {/* Day cells */}
          <View style={styles.daysGrid}>
            {cells.map((key, idx) => {
              if (!key) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }

              const isToday = key === todayStr;
              const [y, mo, d] = key.split("-").map(Number);
              const cellDate = new Date(y, mo - 1, d);
              const isFuture = cellDate > today && !isToday;

              const plan = state.plans[key];
              const isSkipped = !!plan?.skipped;
              const hasPlan = !isSkipped && !!plan && plan.habitIds.length > 0;
              let pct = 0;
              if (hasPlan) {
                const total = plan.habitIds.length;
                const done = plan.habitIds.filter((id) => plan.entries[id]?.done).length;
                pct = total === 0 ? 0 : Math.round((done / total) * 100);
              }

              const { bg, text } = getDayColor(hasPlan, pct, isToday, isFuture, isSkipped, c);

              return (
                <Pressable
                  key={key}
                  onPress={() => !isFuture && setSelectedDay(key)}
                  disabled={isFuture}
                  style={({ pressed }) => [
                    styles.dayCell,
                    {
                      backgroundColor: bg,
                      borderRadius: 10,
                      borderWidth: isToday ? 2 : 0,
                      borderColor: isToday ? c.primary : "transparent",
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      {
                        color: isToday ? c.primary : text,
                        fontFamily: isToday ? "Inter_700Bold" : "Inter_500Medium",
                        textDecorationLine: isSkipped ? "line-through" : "none",
                      },
                    ]}
                  >
                    {d}
                  </Text>
                  {isSkipped ? (
                    <View style={[styles.dotIndicator, { backgroundColor: c.mutedForeground + "50" }]} />
                  ) : hasPlan && !isFuture ? (
                    <View
                      style={[
                        styles.dotIndicator,
                        {
                          backgroundColor:
                            pct === 100 ? c.success
                            : pct >= 60 ? c.primary
                            : pct > 0 ? c.accent
                            : c.mutedForeground + "80",
                        },
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <LegendItem color={c.success} label="Tam" />
          <LegendItem color={c.primary} label="İyi" />
          <LegendItem color={c.accent} label="Kısmi" />
          <LegendItem color={c.mutedForeground + "80"} label="Sıfır" />
        </View>
      </ScrollView>

      <DayDetailSheet
        visible={!!selectedDay}
        dateKey={selectedDay}
        onClose={() => setSelectedDay(null)}
      />
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  const c = useColors();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendLabel, { color: c.mutedForeground }]}>{label}</Text>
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
  pageTitle: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 20,
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  navBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  calendarCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    marginBottom: 14,
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  weekCell: {
    flex: 1,
    alignItems: "center",
  },
  weekLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dayNumber: {
    fontSize: 14,
  },
  dotIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 4,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
