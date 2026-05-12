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

import { AddHabitModal } from "@/components/AddHabitModal";
import { SortableHabitList } from "@/components/SortableHabitList";
import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { useHaptics } from "@/hooks/useHaptics";
import { addDays, todayKey } from "@/lib/date";
import type { Habit } from "@/types/habit";

function SuggestionChip({
  habit,
  active,
  hint,
  onPress,
}: {
  habit: Habit;
  active: boolean;
  hint: string;
  onPress: () => void;
}) {
  const c = useColors();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.suggestionChip,
        {
          backgroundColor: active ? habit.color + "14" : c.card,
          borderColor: active ? habit.color : c.border,
          borderRadius: c.radius,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <View style={styles.suggestionTop}>
        <View
          style={[
            styles.suggestionIconBox,
            { backgroundColor: habit.color + "18" },
          ]}
        >
          <Feather name={habit.icon as any} size={16} color={habit.color} />
        </View>
        <View
          style={[
            styles.suggestionToggle,
            {
              borderColor: active ? habit.color : c.border,
              backgroundColor: active ? habit.color : "transparent",
            },
          ]}
        >
          <Feather
            name={active ? "check" : "plus"}
            size={12}
            color={active ? "#FFFFFF" : c.mutedForeground}
          />
        </View>
      </View>

      <Text
        style={[styles.suggestionTitle, { color: c.foreground }]}
        numberOfLines={1}
      >
        {habit.title}
      </Text>
      <Text
        style={[styles.suggestionHint, { color: c.mutedForeground }]}
        numberOfLines={1}
      >
        {hint}
      </Text>
    </Pressable>
  );
}

export default function PlanScreen() {
  const c = useColors();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const {
    state,
    sortedHabits,
    todayPlan,
    toggleInPlan,
    addHabit,
    updateHabit,
    deleteHabit,
    reorderHabits,
  } = useHabits();

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);

  const now = new Date();
  const date = todayKey(now);
  const yesterday = todayKey(addDays(now, -1));
  const frequentStart = todayKey(addDays(now, -30));

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 90;

  const habitMap = useMemo(
    () => new Map(sortedHabits.map((habit) => [habit.id, habit])),
    [sortedHabits],
  );

  const selectedIds = useMemo(() => new Set(todayPlan.habitIds), [todayPlan.habitIds]);

  const yesterdayHabits = useMemo(() => {
    const plan = state.plans[yesterday];
    if (!plan || plan.skipped) return [];

    return plan.habitIds
      .map((habitId) => habitMap.get(habitId))
      .filter((habit): habit is Habit => !!habit);
  }, [habitMap, state.plans, yesterday]);

  const frequentSuggestions = useMemo(() => {
    const counts = new Map<string, number>();

    for (const [planDate, plan] of Object.entries(state.plans)) {
      if (plan.skipped || planDate >= date || planDate < frequentStart) continue;

      for (const habitId of new Set(plan.habitIds)) {
        counts.set(habitId, (counts.get(habitId) ?? 0) + 1);
      }
    }

    const yesterdayIds = new Set(yesterdayHabits.map((habit) => habit.id));

    return sortedHabits
      .map((habit) => ({ habit, count: counts.get(habit.id) ?? 0 }))
      .filter(({ habit, count }) => count > 0 && !yesterdayIds.has(habit.id))
      .sort(
        (a, b) =>
          b.count - a.count || a.habit.title.localeCompare(b.habit.title, "tr"),
      )
      .slice(0, 6);
  }, [date, frequentStart, sortedHabits, state.plans, yesterdayHabits]);

  const hasSuggestions =
    yesterdayHabits.length > 0 || frequentSuggestions.length > 0;

  const handleDelete = (habit: Habit) => {
    deleteHabit(habit.id);
    setEditing(null);
  };

  const toggleSuggestion = (habitId: string) => {
    haptics.selection();
    toggleInPlan(date, habitId);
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
        scrollEventThrottle={16}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: c.mutedForeground }]}>
              GÜNÜ PLANLA
            </Text>
            <Text style={[styles.title, { color: c.foreground }]}>
              Odaklarım
            </Text>
          </View>
        </View>

        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Maddeleri seçerek bugünün listesine ekle. Uzun basarak sırala.
        </Text>

        <Pressable
          onPress={() => setAdding(true)}
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: c.primary,
              borderRadius: c.radius,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="plus" size={18} color={c.primaryForeground} />
          <Text style={[styles.addBtnText, { color: c.primaryForeground }]}>
            Yeni madde
          </Text>
        </Pressable>

        {hasSuggestions ? (
          <View style={styles.suggestionsWrap}>
            <View style={styles.suggestionsHeader}>
              <Text style={[styles.suggestionsTitle, { color: c.foreground }]}>
                Önerilen seçimler
              </Text>
              <Text
                style={[styles.suggestionsSub, { color: c.mutedForeground }]}
              >
                Dünden gelen akış ve son 30 günlük alışkanlık düzenin.
              </Text>
            </View>

            {yesterdayHabits.length > 0 ? (
              <View style={styles.suggestionSection}>
                <View style={styles.sectionHead}>
                  <Text style={[styles.sectionTitle, { color: c.foreground }]}>
                    Dün seçilenler
                  </Text>
                  <Text style={[styles.sectionMeta, { color: c.mutedForeground }]}>
                    Dün listende olan maddeler
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.suggestionRow}
                >
                  {yesterdayHabits.map((habit) => (
                    <SuggestionChip
                      key={`yesterday-${habit.id}`}
                      habit={habit}
                      active={selectedIds.has(habit.id)}
                      hint="Dün de seçmiştin"
                      onPress={() => toggleSuggestion(habit.id)}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {frequentSuggestions.length > 0 ? (
              <View style={styles.suggestionSection}>
                <View style={styles.sectionHead}>
                  <Text style={[styles.sectionTitle, { color: c.foreground }]}>
                    Sık seçilenler
                  </Text>
                  <Text style={[styles.sectionMeta, { color: c.mutedForeground }]}>
                    Son 30 günde en çok planladıkların
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.suggestionRow}
                >
                  {frequentSuggestions.map(({ habit, count }) => (
                    <SuggestionChip
                      key={`frequent-${habit.id}`}
                      habit={habit}
                      active={selectedIds.has(habit.id)}
                      hint={`${count} kez seçildi`}
                      onPress={() => toggleSuggestion(habit.id)}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        ) : null}

        {sortedHabits.length > 1 && Platform.OS !== "web" ? (
          <View style={styles.dragHint}>
            <Feather name="menu" size={13} color={c.mutedForeground} />
            <Text style={[styles.dragHintText, { color: c.mutedForeground }]}>
              Sıralamak için ☰ simgesine uzun bas ve sürükle
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: 16 }}>
          {sortedHabits.length > 0 ? (
            <SortableHabitList
              habits={sortedHabits}
              selectedIds={todayPlan.habitIds}
              onToggle={(habitId) => {
                haptics.selection();
                toggleInPlan(date, habitId);
              }}
              onEdit={(habit) => setEditing(habit)}
              onReorder={reorderHabits}
            />
          ) : (
            <View
              style={[
                styles.emptyCard,
                { borderColor: c.border, borderRadius: c.radius },
              ]}
            >
              <Feather name="plus-circle" size={28} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                Henüz hiç madde eklenmedi.{"\n"}"Yeni madde" ile başla.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <AddHabitModal
        visible={adding || !!editing}
        initial={editing}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        onSubmit={(data) => {
          if (editing) {
            updateHabit(editing.id, data);
          } else {
            addHabit(data);
          }
          setAdding(false);
          setEditing(null);
        }}
        onDelete={editing ? () => handleDelete(editing) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 0,
  },
  eyebrow: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 16,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    marginTop: 4,
  },
  addBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  suggestionsWrap: {
    marginTop: 18,
    gap: 16,
  },
  suggestionsHeader: {
    gap: 4,
  },
  suggestionsTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  suggestionsSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  suggestionSection: {
    gap: 8,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  sectionMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  suggestionRow: {
    gap: 10,
    paddingRight: 20,
  },
  suggestionChip: {
    width: 164,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  suggestionTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  suggestionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionToggle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  suggestionHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  dragHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 14,
    marginBottom: -4,
  },
  dragHintText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  emptyCard: {
    padding: 32,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
});
