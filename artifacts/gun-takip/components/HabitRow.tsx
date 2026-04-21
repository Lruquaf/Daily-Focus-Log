import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { Habit, HabitEntry, HabitField } from "@/types/habit";

interface Props {
  habit: Habit;
  entry?: HabitEntry;
  onToggle: () => void;
  onPress: () => void;
}

function summarizeField(f: HabitField, v: unknown): string | null {
  if (v === undefined || v === null || v === "") return null;
  if (f.type === "number") {
    const n = typeof v === "number" ? v : parseFloat(String(v));
    if (Number.isNaN(n)) return null;
    return `${n}${f.unit ? " " + f.unit : ""}`;
  }
  if (f.type === "text" || f.type === "longText") {
    const s = String(v).trim();
    return s.length > 0 ? s : null;
  }
  if (f.type === "checkbox") {
    return v ? f.label : null;
  }
  if (f.type === "checklist") {
    const arr = Array.isArray(v) ? (v as string[]) : [];
    if (arr.length === 0) return null;
    const total = (f.options ?? []).length;
    return `${f.label}: ${arr.length}/${total}`;
  }
  if (f.type === "slider") {
    const n = typeof v === "number" ? v : 0;
    if (n <= 0) return null;
    return `${f.label} ${n}/${f.max ?? 5}`;
  }
  return null;
}

export function entrySummary(habit: Habit, entry?: HabitEntry): string | null {
  if (!entry) return null;
  const parts: string[] = [];
  for (const f of habit.fields) {
    const v = entry.values?.[f.id];
    const s = summarizeField(f, v);
    if (s) parts.push(s);
  }
  if (entry.note) parts.push(entry.note);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function HabitRow({ habit, entry, onToggle, onPress }: Props) {
  const c = useColors();
  const done = !!entry?.done;
  const summary = entrySummary(habit, entry);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: c.card,
          borderColor: c.border,
          borderRadius: c.radius,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: habit.color + "1A" }]}>
        <Feather name={habit.icon as any} size={20} color={habit.color} />
      </View>

      <View style={styles.body}>
        <Text
          style={[
            styles.title,
            {
              color: c.foreground,
              textDecorationLine: done ? "line-through" : "none",
              opacity: done ? 0.7 : 1,
            },
          ]}
          numberOfLines={1}
        >
          {habit.title}
        </Text>
        {summary ? (
          <Text
            style={[styles.summary, { color: c.mutedForeground }]}
            numberOfLines={2}
          >
            {summary}
          </Text>
        ) : (
          <Text style={[styles.summary, { color: c.mutedForeground }]}>
            Detay eklemek için dokun
          </Text>
        )}
      </View>

      <Pressable
        onPress={() => {
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
              () => {},
            );
          }
          onToggle();
        }}
        hitSlop={10}
        style={({ pressed }) => [
          styles.checkBox,
          {
            borderColor: done ? c.primary : c.border,
            backgroundColor: done ? c.primary : "transparent",
            opacity: pressed ? 0.7 : 1,
          },
        ]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
      >
        {done ? (
          <Feather name="check" size={18} color={c.primaryForeground} />
        ) : null}
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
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
  body: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  summary: { fontSize: 13, fontFamily: "Inter_400Regular" },
  checkBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
