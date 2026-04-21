import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddHabitModal } from "@/components/AddHabitModal";
import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { todayKey } from "@/lib/date";
import type { Habit } from "@/types/habit";

export default function PlanScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state, todayPlan, toggleInPlan, addHabit, updateHabit, deleteHabit } =
    useHabits();

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);

  const date = todayKey();
  const habits = [...state.habits].sort((a, b) => a.createdAt - b.createdAt);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 90;

  const handleDelete = (h: Habit) => {
    Alert.alert(
      "Sil",
      `"${h.title}" silinsin mi? Geçmiş kayıtlardaki bu maddeye ait veriler de silinir.`,
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: () => {
            deleteHabit(h.id);
            setEditing(null);
          },
        },
      ],
    );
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
          GÜNÜ PLANLA
        </Text>
        <Text style={[styles.title, { color: c.foreground }]}>
          Bugün hangi maddelere odaklanacaksın?
        </Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Maddeleri seçerek bugünün listesine ekle. İstediğin alanlarla yeni
          madde de oluşturabilirsin.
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

        <View style={{ gap: 8, marginTop: 20 }}>
          {habits.map((h) => {
            const selected = todayPlan.habitIds.includes(h.id);
            return (
              <View
                key={h.id}
                style={[
                  styles.row,
                  {
                    backgroundColor: c.card,
                    borderColor: selected ? h.color : c.border,
                    borderRadius: c.radius,
                    borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    if (Platform.OS !== "web") {
                      Haptics.selectionAsync().catch(() => {});
                    }
                    toggleInPlan(date, h.id);
                  }}
                  style={styles.rowMain}
                >
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: h.color + "1A" },
                    ]}
                  >
                    <Feather name={h.icon as any} size={20} color={h.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.rowTitle, { color: c.foreground }]}
                      numberOfLines={1}
                    >
                      {h.title}
                    </Text>
                    {h.fields.length > 0 || h.hasDailyNote ? (
                      <Text
                        style={[styles.rowMeta, { color: c.mutedForeground }]}
                        numberOfLines={1}
                      >
                        {h.fields.length > 0
                          ? `${h.fields.length} alan`
                          : ""}
                        {h.fields.length > 0 && h.hasDailyNote ? " · " : ""}
                        {h.hasDailyNote ? "günlük not" : ""}
                      </Text>
                    ) : null}
                  </View>
                  <View
                    style={[
                      styles.toggleBox,
                      {
                        borderColor: selected ? h.color : c.border,
                        backgroundColor: selected ? h.color : "transparent",
                      },
                    ]}
                  >
                    {selected ? (
                      <Feather name="check" size={14} color="#fff" />
                    ) : null}
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => setEditing(h)}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.editBtn,
                    { opacity: pressed ? 0.5 : 1 },
                  ]}
                >
                  <Feather
                    name="more-horizontal"
                    size={18}
                    color={c.mutedForeground}
                  />
                </Pressable>
              </View>
            );
          })}
        </View>

        {state.habits.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: c.border, borderRadius: c.radius },
            ]}
          >
            <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
              Henüz hiç madde eklenmedi.
            </Text>
          </View>
        ) : null}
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
  eyebrow: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    marginBottom: 16,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  addBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  row: { flexDirection: "row", alignItems: "center" },
  rowMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  rowMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  toggleBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  editBtn: { paddingHorizontal: 14, paddingVertical: 16 },
  emptyCard: {
    marginTop: 24,
    padding: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
