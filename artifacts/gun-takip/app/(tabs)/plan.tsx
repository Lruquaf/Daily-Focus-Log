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
import { DataManagementSheet } from "@/components/DataManagementSheet";
import { SortableHabitList } from "@/components/SortableHabitList";
import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import { todayKey } from "@/lib/date";
import type { Habit } from "@/types/habit";

export default function PlanScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const {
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
  const [showData, setShowData] = useState(false);

  const date = todayKey();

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
        // Disable scroll while drag is in progress (handled inside SortableHabitList)
        scrollEventThrottle={16}
      >
        {/* Header row */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: c.mutedForeground }]}>
              GÜNÜ PLANLA
            </Text>
            <Text style={[styles.title, { color: c.foreground }]}>
              Bugün odaklanacakların
            </Text>
          </View>
          <Pressable
            onPress={() => setShowData(true)}
            hitSlop={10}
            style={({ pressed }) => [
              styles.dataBtn,
              {
                backgroundColor: c.muted,
                borderRadius: c.radius - 4,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Feather name="database" size={16} color={c.mutedForeground} />
          </Pressable>
        </View>

        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Maddeleri seçerek bugünün listesine ekle. Uzun basarak sırala.
        </Text>

        {/* Add button */}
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

        {/* Drag hint */}
        {sortedHabits.length > 1 && Platform.OS !== "web" ? (
          <View style={styles.dragHint}>
            <Feather name="menu" size={13} color={c.mutedForeground} />
            <Text style={[styles.dragHintText, { color: c.mutedForeground }]}>
              Sıralamak için ☰ simgesine uzun bas ve sürükle
            </Text>
          </View>
        ) : null}

        {/* Sortable list */}
        <View style={{ marginTop: 16 }}>
          {sortedHabits.length > 0 ? (
            <SortableHabitList
              habits={sortedHabits}
              selectedIds={todayPlan.habitIds}
              onToggle={(id) => {
                if (Platform.OS !== "web") {
                  Haptics.selectionAsync().catch(() => {});
                }
                toggleInPlan(date, id);
              }}
              onEdit={(h) => setEditing(h)}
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

      <DataManagementSheet
        visible={showData}
        onClose={() => setShowData(false)}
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
  dataBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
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
  dragHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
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
