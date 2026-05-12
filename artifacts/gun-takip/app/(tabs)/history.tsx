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
import type { DailyPlan, Habit } from "@/types/habit";

const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

const WEEKDAY_LABELS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

type OverallTone = "empty" | "full" | "good" | "partial" | "zero" | "skip";
type HabitTone = "idle" | "done" | "missed" | "skip";
type MarkerType = "dot" | "moon";

interface OverallDayState {
  hasPlan: boolean;
  pct: number;
  done: number;
  total: number;
  isSkipped: boolean;
  tone: OverallTone;
}

interface HabitDayState {
  planned: boolean;
  done: boolean;
  isSkipped: boolean;
  tone: HabitTone;
}

interface CellPalette {
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  markerColor?: string;
  markerType?: MarkerType;
}

function toMondayIndex(jsDay: number): number {
  return (jsDay + 6) % 7;
}

function buildCalendarDays(year: number, month: number): Array<string | null> {
  const firstDate = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = toMondayIndex(firstDate.getDay());
  const cells: Array<string | null> = [];

  for (let i = 0; i < startOffset; i++) cells.push(null);

  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push(key);
  }

  return cells;
}

function buildMonthKeys(year: number, month: number): string[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const keys: string[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    keys.push(
      `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }

  return keys;
}

function getOverallDayState(plan?: DailyPlan): OverallDayState {
  if (!plan) {
    return {
      hasPlan: false,
      pct: 0,
      done: 0,
      total: 0,
      isSkipped: false,
      tone: "empty",
    };
  }

  if (plan.skipped) {
    return {
      hasPlan: false,
      pct: 0,
      done: 0,
      total: 0,
      isSkipped: true,
      tone: "skip",
    };
  }

  const total = plan.habitIds.length;
  if (total === 0) {
    return {
      hasPlan: false,
      pct: 0,
      done: 0,
      total: 0,
      isSkipped: false,
      tone: "empty",
    };
  }

  const done = plan.habitIds.filter((id) => plan.entries[id]?.done).length;
  const pct = Math.round((done / total) * 100);
  const tone =
    pct === 100 ? "full" : pct > 50 ? "good" : pct > 0 ? "partial" : "zero";

  return { hasPlan: true, pct, done, total, isSkipped: false, tone };
}

function getHabitDayState(
  plan: DailyPlan | undefined,
  habitId: string,
): HabitDayState {
  if (!plan) {
    return { planned: false, done: false, isSkipped: false, tone: "idle" };
  }

  if (plan.skipped) {
    return { planned: false, done: false, isSkipped: true, tone: "skip" };
  }

  const planned = plan.habitIds.includes(habitId);
  const done = planned && !!plan.entries[habitId]?.done;

  return {
    planned,
    done,
    isSkipped: false,
    tone: !planned ? "idle" : done ? "done" : "missed",
  };
}

function getOverallPalette(
  day: OverallDayState,
  isFuture: boolean,
  colors: ReturnType<typeof useColors>,
): CellPalette {
  if (isFuture || day.tone === "empty") {
    return {
      backgroundColor: "transparent",
      textColor: colors.mutedForeground,
      borderColor: "transparent",
    };
  }

  if (day.tone === "skip") {
    return {
      backgroundColor: colors.secondary,
      textColor: colors.mutedForeground,
      borderColor: colors.border,
      markerType: "moon",
      markerColor: colors.primary,
    };
  }

  if (day.tone === "full") {
    return {
      backgroundColor: colors.successSoft,
      textColor: colors.success,
      borderColor: colors.success + "28",
      markerType: "dot",
      markerColor: colors.success,
    };
  }

  if (day.tone === "good") {
    return {
      backgroundColor: colors.primary + "1A",
      textColor: colors.primary,
      borderColor: colors.primary + "20",
      markerType: "dot",
      markerColor: colors.primary,
    };
  }

  if (day.tone === "partial") {
    return {
      backgroundColor: colors.accent + "16",
      textColor: colors.accent,
      borderColor: colors.accent + "18",
      markerType: "dot",
      markerColor: colors.accent,
    };
  }

  return {
    backgroundColor: colors.muted,
    textColor: colors.mutedForeground,
    borderColor: colors.border,
    markerType: "dot",
    markerColor: colors.mutedForeground + "90",
  };
}

function getHabitPalette(
  day: HabitDayState,
  habitColor: string,
  isFuture: boolean,
  colors: ReturnType<typeof useColors>,
): CellPalette {
  if (isFuture || day.tone === "idle") {
    return {
      backgroundColor: "transparent",
      textColor: colors.mutedForeground,
      borderColor: "transparent",
    };
  }

  if (day.tone === "skip") {
    return {
      backgroundColor: colors.secondary,
      textColor: colors.mutedForeground,
      borderColor: colors.border,
      markerType: "moon",
      markerColor: colors.primary,
    };
  }

  if (day.tone === "done") {
    return {
      backgroundColor: habitColor + "18",
      textColor: habitColor,
      borderColor: habitColor + "24",
      markerType: "dot",
      markerColor: habitColor,
    };
  }

  return {
    backgroundColor: colors.card,
    textColor: colors.mutedForeground,
    borderColor: habitColor + "24",
    markerType: "dot",
    markerColor: colors.accent,
  };
}

function Marker({
  type,
  color,
  compact = false,
}: {
  type: MarkerType;
  color: string;
  compact?: boolean;
}) {
  if (type === "moon") {
    return <Feather name="moon" size={compact ? 7 : 8} color={color} />;
  }

  return (
    <View
      style={[
        styles.dotIndicator,
        compact ? styles.dotIndicatorCompact : null,
        { backgroundColor: color },
      ]}
    />
  );
}

function LegendItem({
  label,
  color,
  icon,
}: {
  label: string;
  color: string;
  icon?: "moon";
}) {
  const c = useColors();

  return (
    <View style={styles.legendItem}>
      {icon === "moon" ? (
        <Feather name="moon" size={12} color={color} />
      ) : (
        <View style={[styles.legendDot, { backgroundColor: color }]} />
      )}
      <Text style={[styles.legendLabel, { color: c.mutedForeground }]}>
        {label}
      </Text>
    </View>
  );
}

function HistoryGrid({
  cells,
  today,
  todayStr,
  showWeekdays = false,
  compact = false,
  getPalette,
  isSkipped,
  onDayPress,
}: {
  cells: Array<string | null>;
  today: Date;
  todayStr: string;
  showWeekdays?: boolean;
  compact?: boolean;
  getPalette: (key: string, isFuture: boolean) => CellPalette;
  isSkipped: (key: string) => boolean;
  onDayPress?: (key: string) => void;
}) {
  const c = useColors();

  return (
    <>
      {showWeekdays ? (
        <View style={styles.weekRow}>
          {WEEKDAY_LABELS.map((label) => (
            <View key={label} style={styles.weekCell}>
              <Text style={[styles.weekLabel, { color: c.mutedForeground }]}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.daysGrid}>
        {cells.map((key, idx) => {
          if (!key) {
            return (
              <View
                key={`empty-${idx}`}
                style={[
                  compact ? styles.compactDayCell : styles.dayCell,
                  compact ? styles.compactEmptyDayCell : null,
                ]}
              />
            );
          }

          const [year, month, day] = key.split("-").map(Number);
          const cellDate = new Date(year, month - 1, day);
          const isToday = key === todayStr;
          const isFuture = cellDate > today && !isToday;
          const palette = getPalette(key, isFuture);
          const skipped = isSkipped(key);
          const isInteractive = !!onDayPress && !isFuture;
          const hasCustomBorder =
            palette.borderColor !== "transparent" || isToday;

          return (
            <Pressable
              key={key}
              disabled={!isInteractive}
              onPress={isInteractive ? () => onDayPress?.(key) : undefined}
              style={({ pressed }) => [
                compact ? styles.compactDayCell : styles.dayCell,
                {
                  backgroundColor: palette.backgroundColor,
                  borderRadius: compact ? 8 : 10,
                  borderWidth: isToday ? (compact ? 1.5 : 2) : hasCustomBorder ? 1 : 0,
                  borderColor: isToday ? c.primary : palette.borderColor,
                  opacity: pressed && isInteractive ? 0.72 : 1,
                },
              ]}
            >
              <Text
                style={[
                  compact ? styles.compactDayNumber : styles.dayNumber,
                  {
                    color: isToday ? c.primary : palette.textColor,
                    fontFamily: isToday
                      ? "Inter_700Bold"
                      : compact
                        ? "Inter_500Medium"
                        : "Inter_600SemiBold",
                    textDecorationLine: skipped ? "line-through" : "none",
                    opacity: isFuture ? 0.5 : palette.backgroundColor === "transparent" ? 0.7 : 1,
                  },
                ]}
              >
                {day}
              </Text>

              {palette.markerType && palette.markerColor ? (
                <Marker
                  type={palette.markerType}
                  color={palette.markerColor}
                  compact={compact}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export default function HistoryScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state } = useHabits();

  const today = new Date();
  const todayStr = todayKey();

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const availableHabits = useMemo(
    () => state.habits.filter((habit) => !habit.archived),
    [state.habits],
  );

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((year) => year - 1);
      return;
    }

    setViewMonth((month) => month - 1);
  }

  function nextMonth() {
    const isCurrentMonth =
      viewYear === today.getFullYear() && viewMonth === today.getMonth();

    if (isCurrentMonth) return;

    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((year) => year + 1);
      return;
    }

    setViewMonth((month) => month + 1);
  }

  const cells = useMemo(
    () => buildCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const monthKeys = useMemo(
    () => buildMonthKeys(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const isCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const overallStats = useMemo(() => {
    let plannedDays = 0;
    let totalPct = 0;
    let fullDays = 0;
    let goodDays = 0;
    let partialDays = 0;
    let zeroDays = 0;
    let skippedDays = 0;

    for (const key of monthKeys) {
      const day = getOverallDayState(state.plans[key]);

      if (day.isSkipped) {
        skippedDays++;
        continue;
      }

      if (!day.hasPlan) continue;

      plannedDays++;
      totalPct += day.pct;

      if (day.tone === "full") fullDays++;
      if (day.tone === "good") goodDays++;
      if (day.tone === "partial") partialDays++;
      if (day.tone === "zero") zeroDays++;
    }

    return {
      plannedDays,
      averagePct: plannedDays > 0 ? Math.round(totalPct / plannedDays) : 0,
      fullDays,
      goodDays,
      partialDays,
      zeroDays,
      skippedDays,
    };
  }, [monthKeys, state.plans]);

  const habitStats = useMemo(
    () =>
      availableHabits.map((habit) => {
        let plannedDays = 0;
        let doneDays = 0;
        let missedDays = 0;

        for (const key of monthKeys) {
          const day = getHabitDayState(state.plans[key], habit.id);
          if (day.tone === "skip" || day.tone === "idle") continue;

          plannedDays++;
          if (day.done) {
            doneDays++;
          } else {
            missedDays++;
          }
        }

        return {
          habit,
          plannedDays,
          doneDays,
          missedDays,
          successPct: plannedDays > 0 ? Math.round((doneDays / plannedDays) * 100) : 0,
        };
      }),
    [availableHabits, monthKeys, state.plans],
  );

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
        <Text style={[styles.pageTitle, { color: c.foreground }]}>
          Takvim Heatmap
        </Text>

        <View style={styles.monthNav}>
          <Pressable
            onPress={prevMonth}
            hitSlop={10}
            style={({ pressed }) => [
              styles.navBtn,
              {
                backgroundColor: c.muted,
                borderRadius: 20,
                opacity: pressed ? 0.6 : 1,
              },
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

        <View
          style={[
            styles.generalCard,
            {
              backgroundColor: c.card,
              borderColor: c.border,
              borderRadius: c.radius,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: c.foreground }]}>
              Genel Takvim
            </Text>
            <Text style={[styles.cardSub, { color: c.mutedForeground }]}>
              Güne dokunarak detayları gör. İzin günü işaretleme sadece burada
              yapılabilir.
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <View style={[styles.summaryChip, { backgroundColor: c.muted }]}>
              <Feather name="calendar" size={13} color={c.mutedForeground} />
              <Text style={[styles.summaryText, { color: c.mutedForeground }]}>
                {overallStats.plannedDays} planlı gün
              </Text>
            </View>
            <View
              style={[styles.summaryChip, { backgroundColor: c.primary + "12" }]}
            >
              <Feather name="bar-chart-2" size={13} color={c.primary} />
              <Text style={[styles.summaryText, { color: c.primary }]}>
                Ortalama %{overallStats.averagePct}
              </Text>
            </View>
          </View>

          <HistoryGrid
            cells={cells}
            today={today}
            todayStr={todayStr}
            showWeekdays
            getPalette={(key, isFuture) =>
              getOverallPalette(getOverallDayState(state.plans[key]), isFuture, c)
            }
            isSkipped={(key) => !!state.plans[key]?.skipped}
            onDayPress={setSelectedDay}
          />

          <View style={styles.legend}>
            <LegendItem label="Tam" color={c.success} />
            <LegendItem label="İyi" color={c.primary} />
            <LegendItem label="Kısmi" color={c.accent} />
            <LegendItem label="Sıfır" color={c.mutedForeground} />
            <LegendItem label="İzin günü" color={c.primary} icon="moon" />
          </View>

          <View style={styles.stateChipRow}>
            <View style={[styles.stateChip, { backgroundColor: c.successSoft }]}>
              <Text style={[styles.stateChipText, { color: c.success }]}>
                {overallStats.fullDays} tam
              </Text>
            </View>
            <View
              style={[styles.stateChip, { backgroundColor: c.primary + "14" }]}
            >
              <Text style={[styles.stateChipText, { color: c.primary }]}>
                {overallStats.goodDays} iyi
              </Text>
            </View>
            <View
              style={[styles.stateChip, { backgroundColor: c.accent + "14" }]}
            >
              <Text style={[styles.stateChipText, { color: c.accent }]}>
                {overallStats.partialDays} kısmi
              </Text>
            </View>
            <View style={[styles.stateChip, { backgroundColor: c.muted }]}>
              <Text
                style={[styles.stateChipText, { color: c.mutedForeground }]}
              >
                {overallStats.zeroDays} sıfır
              </Text>
            </View>
            <View style={[styles.stateChip, { backgroundColor: c.secondary }]}>
              <Text
                style={[styles.stateChipText, { color: c.mutedForeground }]}
              >
                {overallStats.skippedDays} izin
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>
            Madde Takvimleri
          </Text>
          <Text style={[styles.sectionSub, { color: c.mutedForeground }]}>
            Her odak için ekli, tamamlanan ve açık kalan günleri ayrı gör.
          </Text>
        </View>

        <View style={styles.legend}>
          <LegendItem label="Yapıldı" color={c.success} />
          <LegendItem label="Ekli ama açık" color={c.accent} />
          <LegendItem label="Ekli değil" color={c.mutedForeground} />
          <LegendItem label="İzin günü" color={c.primary} icon="moon" />
        </View>

        {habitStats.length > 0 ? (
          <View style={styles.habitList}>
            {habitStats.map(({ habit, plannedDays, doneDays, missedDays, successPct }) => (
              <View
                key={habit.id}
                style={[
                  styles.habitCard,
                  {
                    backgroundColor: c.card,
                    borderColor: c.border,
                    borderRadius: c.radius,
                  },
                ]}
              >
                <View style={styles.habitHeader}>
                  <View
                    style={[
                      styles.habitIconBox,
                      { backgroundColor: habit.color + "16" },
                    ]}
                  >
                    <Feather
                      name={habit.icon as any}
                      size={16}
                      color={habit.color}
                    />
                  </View>
                  <View style={styles.habitHeaderBody}>
                    <Text style={[styles.habitTitle, { color: c.foreground }]}>
                      {habit.title}
                    </Text>
                    <Text
                      style={[
                        styles.habitMeta,
                        { color: c.mutedForeground },
                      ]}
                    >
                      {plannedDays} planlı gün · {doneDays} tamam · {missedDays} açık
                    </Text>
                  </View>
                  <Text style={[styles.habitPct, { color: habit.color }]}>
                    %{successPct}
                  </Text>
                </View>

                <HistoryGrid
                  cells={cells}
                  today={today}
                  todayStr={todayStr}
                  compact
                  getPalette={(key, isFuture) =>
                    getHabitPalette(
                      getHabitDayState(state.plans[key], habit.id),
                      habit.color,
                      isFuture,
                      c,
                    )
                  }
                  isSkipped={(key) => !!state.plans[key]?.skipped}
                />
              </View>
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: c.card,
                borderColor: c.border,
                borderRadius: c.radius,
              },
            ]}
          >
            <Feather name="layers" size={22} color={c.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>
              Henüz aktif madde yok
            </Text>
            <Text style={[styles.emptySub, { color: c.mutedForeground }]}>
              Takvimler burada görünmeye başlamak için önce odak eklenmeli.
            </Text>
          </View>
        )}
      </ScrollView>

      <DayDetailSheet
        visible={!!selectedDay}
        dateKey={selectedDay}
        onClose={() => setSelectedDay(null)}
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
  pageTitle: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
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
  generalCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    marginBottom: 24,
  },
  cardHeader: {
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  cardSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  summaryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  summaryText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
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
    gap: 3,
  },
  compactDayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 4,
  },
  compactEmptyDayCell: {
    opacity: 0.4,
  },
  dayNumber: {
    fontSize: 14,
  },
  compactDayNumber: {
    fontSize: 11,
  },
  dotIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dotIndicatorCompact: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 12,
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
    fontFamily: "Inter_500Medium",
  },
  stateChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  stateChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stateChipText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  sectionHeader: {
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  sectionSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
    marginTop: 4,
  },
  habitList: {
    gap: 14,
    marginTop: 8,
  },
  habitCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
  },
  habitHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  habitIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  habitHeaderBody: {
    flex: 1,
  },
  habitTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  habitMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  habitPct: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  emptyCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  emptySub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 18,
  },
});
