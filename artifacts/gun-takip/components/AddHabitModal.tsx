import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  COLOR_OPTIONS,
  HABIT_TYPE_LABELS,
  ICON_OPTIONS,
} from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import type { Habit, HabitType, IconName } from "@/types/habit";

interface Props {
  visible: boolean;
  initial?: Habit | null;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    type: HabitType;
    icon: IconName;
    color: string;
  }) => void;
  onDelete?: () => void;
}

const TYPE_ORDER: HabitType[] = ["worship", "reading", "technical", "generic"];

export function AddHabitModal({
  visible,
  initial,
  onClose,
  onSubmit,
  onDelete,
}: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState("");
  const [type, setType] = useState<HabitType>("generic");
  const [icon, setIcon] = useState<IconName>("check-circle");
  const [color, setColor] = useState<string>(COLOR_OPTIONS[0] ?? "#0F766E");

  useEffect(() => {
    if (visible) {
      setTitle(initial?.title ?? "");
      setType(initial?.type ?? "generic");
      setIcon(initial?.icon ?? "check-circle");
      setColor(initial?.color ?? COLOR_OPTIONS[0] ?? "#0F766E");
    }
  }, [visible, initial]);

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), type, icon, color });
  };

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
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8 }}
          >
            <Text style={[styles.title, { color: c.foreground }]}>
              {initial ? "Maddeyi düzenle" : "Yeni madde"}
            </Text>

            <Text style={[styles.label, { color: c.mutedForeground }]}>
              İsim
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: c.muted,
                  color: c.foreground,
                  borderColor: c.border,
                  borderRadius: c.radius - 4,
                },
              ]}
              value={title}
              onChangeText={setTitle}
              placeholder="Örn. Sabah namazı"
              placeholderTextColor={c.mutedForeground}
            />

            <Text style={[styles.label, { color: c.mutedForeground }]}>
              Tür
            </Text>
            <View style={styles.typeRow}>
              {TYPE_ORDER.map((t) => {
                const active = type === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    style={[
                      styles.typeChip,
                      {
                        backgroundColor: active ? c.primary : c.muted,
                        borderRadius: c.radius - 6,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeText,
                        {
                          color: active ? c.primaryForeground : c.foreground,
                        },
                      ]}
                    >
                      {HABIT_TYPE_LABELS[t]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: c.mutedForeground }]}>
              Simge
            </Text>
            <View style={styles.iconGrid}>
              {ICON_OPTIONS.map((name) => {
                const active = icon === name;
                return (
                  <Pressable
                    key={name}
                    onPress={() => setIcon(name)}
                    style={[
                      styles.iconCell,
                      {
                        borderColor: active ? color : c.border,
                        backgroundColor: active ? color + "1A" : "transparent",
                        borderRadius: 12,
                      },
                    ]}
                  >
                    <Feather
                      name={name as any}
                      size={20}
                      color={active ? color : c.mutedForeground}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: c.mutedForeground }]}>
              Renk
            </Text>
            <View style={styles.colorRow}>
              {COLOR_OPTIONS.map((col) => {
                const active = color === col;
                return (
                  <Pressable
                    key={col}
                    onPress={() => setColor(col)}
                    style={[
                      styles.colorDot,
                      {
                        backgroundColor: col,
                        borderColor: active ? c.foreground : "transparent",
                      },
                    ]}
                  />
                );
              })}
            </View>

            <View style={styles.actions}>
              {onDelete ? (
                <Pressable
                  onPress={onDelete}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    {
                      borderColor: c.border,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Feather name="trash-2" size={16} color={c.destructive} />
                  <Text style={[styles.btnText, { color: c.destructive }]}>
                    Sil
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={submit}
                disabled={!title.trim()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: c.primary,
                    borderRadius: c.radius,
                    opacity: !title.trim() ? 0.4 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.btnText, { color: c.primaryForeground }]}>
                  {initial ? "Güncelle" : "Ekle"}
                </Text>
              </Pressable>
            </View>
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
  sheet: { maxHeight: "92%", paddingTop: 8 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#9CA3AF",
    alignSelf: "center",
    marginBottom: 12,
    opacity: 0.4,
  },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8 },
  typeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  iconCell: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtn: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
