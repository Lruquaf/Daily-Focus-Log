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

import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { lastNDays, shortDay } from "@/lib/date";
import type { DailyPlan, Habit } from "@/types/habit";

type Range = "week" | "month";

interface NumericTotal {
  fieldId: string;
  label: string;
  unit?: string;
  total: number;
}

interface HabitStat {
  habit: Habit;
  doneDays: number;
  plannedDays: number;
  numerics: NumericTotal[];
  streak: number;
}

function buildStats(
  habits: Habit[],
  plans: Record<string, DailyPlan>,
  days: string[],
): HabitStat[] {
  return habits
    .map((habit) => {
      let doneDays = 0;
      let plannedDays = 0;
      const numericMap = new Map<string, NumericTotal>();
      for (const f of habit.fields) {
        if (f.type === "number") {
          numericMap.set(f.id, {
            fieldId: f.id,
            label: f.label,
            unit: f.unit,
            total: 0,
          });
        }
      }
      for (const d of days) {
        const plan = plans[d];
        if (!plan) continue;
        if (plan.habitIds.includes(habit.id)) plannedDays++;
        const e = plan.entries[habit.id];
        if (e?.done) {
          doneDays++;
          if (e.values) {
            for (const [fid, v] of Object.entries(e.values)) {
              const target = numericMap.get(fid);
              if (target && typeof v === "number") {
                target.total += v;
              }
            }
          }
        }
      }
      let streak = 0;
      for (let i = days.length - 1; i >= 0; i--) {
        const d = days[i];
        if (d && plans[d]?.entries[habit.id]?.done) streak++;
        else break;
      }
      return {
        habit,
        doneDays,
        plannedDays,
        numerics: Array.from(numericMap.values()).filter((n) => n.total > 0),
        streak,
      };
    })
    .sort((a, b) => b.doneDays - a.doneDays);
}

function formatNumeric(n: NumericTotal): string {
  const v = n.total;
  if (n.unit === "dk") {
    if (v < 60) return `${v}dk ${n.label}`;
    const h = Math.floor(v / 60);
    const m = v % 60;
    return m === 0 ? `${h}sa ${n.label}` : `${h}sa ${m}dk ${n.label}`;
  }
  return `${v}${n.unit ? " " + n.unit : ""} ${n.label}`;
}

export default function StatsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state } = useHabits();
  const [range, setRange] = useState<Range>("week");

  const days = useMemo(() => lastNDays(range === "week" ? 7 : 30), [range]);

  const stats = useMemo(
    () => buildStats(state.habits, state.plans, days),
    [state.habits, state.plans, days],
  );

  const totals = useMemo(() => {
    let totalDone = 0;
    let totalPlanned = 0;
    let totalDuration = 0;
    let activeDays = 0;
    for (const d of days) {
      const plan = state.plans[d];
      if (!plan) continue;
      const dayDone = Object.values(plan.entries).filter((e) => e.done).length;
      let dayDuration = 0;
      for (const [hid, entry] of Object.entries(plan.entries)) {
        if (!entry.values) continue;
        const habit = state.habits.find((h) => h.id === hid);
        if (!habit) continue;
        for (const f of habit.fields) {
          if (f.type === "number" && f.unit === "dk") {
            const v = entry.values[f.id];
            if (typeof v === "number") dayDuration += v;
          }
        }
      }
      totalDone += dayDone;
      totalPlanned += plan.habitIds.length;
      totalDuration += dayDuration;
      if (dayDone > 0) activeDays++;
    }
    return { totalDone, totalPlanned, totalDuration, activeDays };
  }, [state.plans, state.habits, days]);

  const dailyBars = useMemo(() => {
    return days.map((d) => {
      const plan = state.plans[d];
      const done = plan
        ? Object.values(plan.entries).filter((e) => e.done).length
        : 0;
      const planned = plan ? Math.max(plan.habitIds.length, done) : 0;
      return { date: d, done, planned };
    });
  }, [state.plans, days]);

  const maxBar = Math.max(1, ...dailyBars.map((b) => b.planned));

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
          İSTATİSTİKLER
        </Text>
        <Text style={[styles.title, { color: c.foreground }]}>İstikrar</Text>

        <View style={styles.rangeRow}>
          {(["week", "month"] as Range[]).map((r) => {
            const active = range === r;
            return (
              <Pressable
                key={r}
                onPress={() => setRange(r)}
                style={[
                  styles.rangeChip,
                  {
                    backgroundColor: active ? c.foreground : c.muted,
                    borderRadius: c.radius - 6,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rangeText,
                    { color: active ? c.background : c.foreground },
                  ]}
                >
                  {r === "week" ? "Son 7 gün" : "Son 30 gün"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.statGrid}>
          <StatCard
            label="Tamamlanan"
            value={String(totals.totalDone)}
            sub={`${totals.totalPlanned} planlanan`}
            color={c.primary}
          />
          <StatCard
            label="Aktif gün"
            value={`${totals.activeDays}/${days.length}`}
            sub="Veri girilen gün"
            color={c.accent}
          />
          <StatCard
            label="Toplam süre"
            value={formatMinutes(totals.totalDuration)}
            sub="Süre alanları"
            color={c.success}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          Günlük tamamlanma
        </Text>
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: c.card,
              borderColor: c.border,
              borderRadius: c.radius,
            },
          ]}
        >
          <View style={styles.chartRow}>
            {dailyBars.map((b, idx) => {
              const hPlanned = (b.planned / maxBar) * 100;
              const hDone = (b.done / maxBar) * 100;
              const dt = new Date(b.date);
              return (
                <View key={b.date} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barPlanned,
                        { height: `${hPlanned}%`, backgroundColor: c.muted },
                      ]}
                    />
                    <View
                      style={[
                        styles.barDone,
                        { height: `${hDone}%`, backgroundColor: c.primary },
                      ]}
                    />
                  </View>
                  {range === "week" || idx % 5 === 0 ? (
                    <Text
                      style={[styles.barLabel, { color: c.mutedForeground }]}
                    >
                      {range === "week" ? shortDay(dt) : dt.getDate()}
                    </Text>
                  ) : (
                    <Text style={styles.barLabel}> </Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          Madde madde
        </Text>
        {stats.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: c.border, borderRadius: c.radius },
            ]}
          >
            <Feather name="bar-chart-2" size={24} color={c.mutedForeground} />
            <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
              Henüz veri yok. Birkaç gün kaydı tutunca burada istikrarın
              görünmeye başlar.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {stats.map((s) => {
              const ratio =
                s.plannedDays > 0
                  ? Math.round((s.doneDays / s.plannedDays) * 100)
                  : 0;
              return (
                <View
                  key={s.habit.id}
                  style={[
                    styles.habitStat,
                    {
                      backgroundColor: c.card,
                      borderColor: c.border,
                      borderRadius: c.radius,
                    },
                  ]}
                >
                  <View style={styles.habitStatHeader}>
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: s.habit.color + "1A" },
                      ]}
                    >
                      <Feather
                        name={s.habit.icon as any}
                        size={18}
                        color={s.habit.color}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.habitTitle, { color: c.foreground }]}
                      >
                        {s.habit.title}
                      </Text>
                      <Text
                        style={[
                          styles.habitMeta,
                          { color: c.mutedForeground },
                        ]}
                      >
                        {s.doneDays} gün tamamlandı
                        {s.numerics.length > 0
                          ? " · " + s.numerics.map(formatNumeric).join(" · ")
                          : ""}
                      </Text>
                    </View>
                    <Text style={[styles.ratio, { color: c.foreground }]}>
                      {ratio}%
                    </Text>
                  </View>
                  <View
                    style={[styles.progressTrack, { backgroundColor: c.muted }]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${ratio}%`, backgroundColor: s.habit.color },
                      ]}
                    />
                  </View>
                  {s.streak > 1 ? (
                    <View style={styles.streakRow}>
                      <Feather name="zap" size={12} color={c.accent} />
                      <Text style={[styles.streakText, { color: c.accent }]}>
                        {s.streak} gün üst üste
                      </Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  const c = useColors();
  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: c.card,
          borderColor: c.border,
          borderRadius: c.radius,
        },
      ]}
    >
      <Text style={[styles.statLabel, { color: c.mutedForeground }]}>
        {label}
      </Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statSub, { color: c.mutedForeground }]}>{sub}</Text>
    </View>
  );
}

function formatMinutes(min: number): string {
  if (min < 60) return `${min}dk`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}sa` : `${h}sa ${m}dk`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  eyebrow: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: { fontSize: 32, fontFamily: "Inter_700Bold", marginBottom: 16 },
  rangeRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  rangeChip: { paddingHorizontal: 14, paddingVertical: 8 },
  rangeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statGrid: { flexDirection: "row", gap: 8, marginBottom: 24 },
  statCard: {
    flex: 1,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold", marginTop: 2 },
  statSub: { fontSize: 11, fontFamily: "Inter_400Regular" },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginBottom: 10,
    marginTop: 8,
  },
  chartCard: {
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 24,
  },
  chartRow: {
    flexDirection: "row",
    height: 140,
    alignItems: "flex-end",
    gap: 6,
  },
  barCol: { flex: 1, alignItems: "center", gap: 6 },
  barTrack: {
    width: "100%",
    height: 110,
    justifyContent: "flex-end",
    position: "relative",
  },
  barPlanned: {
    width: "100%",
    borderRadius: 4,
    position: "absolute",
    bottom: 0,
  },
  barDone: {
    width: "100%",
    borderRadius: 4,
    position: "absolute",
    bottom: 0,
  },
  barLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  habitStat: {
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  habitStatHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  habitTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  habitMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  ratio: { fontSize: 16, fontFamily: "Inter_700Bold" },
  progressTrack: {
    height: 6,
    width: "100%",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%" },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  streakText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  emptyCard: {
    padding: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
});
