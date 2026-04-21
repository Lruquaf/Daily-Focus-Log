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

import { useColors } from "@/hooks/useColors";
import type { Habit, HabitEntry } from "@/types/habit";

interface Props {
  visible: boolean;
  habit: Habit | null;
  initial?: HabitEntry;
  onClose: () => void;
  onSave: (entry: HabitEntry) => void;
  onDelete?: () => void;
}

export function EntryModal({
  visible,
  habit,
  initial,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();

  const [done, setDone] = useState(true);
  const [duration, setDuration] = useState("");
  const [pages, setPages] = useState("");
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (visible) {
      setDone(initial?.done ?? true);
      setDuration(initial?.durationMin ? String(initial.durationMin) : "");
      setPages(initial?.pages ? String(initial.pages) : "");
      setContent(initial?.content ?? "");
      setTopic(initial?.topic ?? "");
      setNote(initial?.note ?? "");
    }
  }, [visible, initial]);

  if (!habit) return null;

  const handleSave = () => {
    const entry: HabitEntry = { done };
    if (habit.type === "reading") {
      const d = parseInt(duration, 10);
      const p = parseInt(pages, 10);
      if (!Number.isNaN(d) && d > 0) entry.durationMin = d;
      if (!Number.isNaN(p) && p > 0) entry.pages = p;
      if (content.trim()) entry.content = content.trim();
    } else if (habit.type === "technical") {
      const d = parseInt(duration, 10);
      if (topic.trim()) entry.topic = topic.trim();
      if (!Number.isNaN(d) && d > 0) entry.durationMin = d;
    } else {
      if (note.trim()) entry.note = note.trim();
    }
    onSave(entry);
  };

  const inputBase = {
    backgroundColor: c.muted,
    color: c.foreground,
    borderColor: c.border,
    borderRadius: c.radius - 4,
  } as const;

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
            <View style={styles.header}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: habit.color + "1A" },
                ]}
              >
                <Feather
                  name={habit.icon as any}
                  size={22}
                  color={habit.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: c.foreground }]}>
                  {habit.title}
                </Text>
                <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
                  Bugünün kaydı
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => setDone((v) => !v)}
              style={[
                styles.doneToggle,
                {
                  borderColor: done ? c.primary : c.border,
                  backgroundColor: done ? c.primary + "12" : "transparent",
                  borderRadius: c.radius,
                },
              ]}
            >
              <View
                style={[
                  styles.checkBox,
                  {
                    borderColor: done ? c.primary : c.border,
                    backgroundColor: done ? c.primary : "transparent",
                  },
                ]}
              >
                {done ? (
                  <Feather name="check" size={16} color={c.primaryForeground} />
                ) : null}
              </View>
              <Text
                style={[
                  styles.doneLabel,
                  { color: done ? c.primary : c.foreground },
                ]}
              >
                {done ? "Bugün yapıldı" : "Yapılmadı olarak işaretle"}
              </Text>
            </Pressable>

            {habit.type === "reading" ? (
              <View style={styles.fieldGroup}>
                <View style={styles.row2}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: c.mutedForeground }]}>
                      Süre (dk)
                    </Text>
                    <TextInput
                      style={[styles.input, inputBase]}
                      value={duration}
                      onChangeText={setDuration}
                      keyboardType="number-pad"
                      placeholder="30"
                      placeholderTextColor={c.mutedForeground}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: c.mutedForeground }]}>
                      Sayfa
                    </Text>
                    <TextInput
                      style={[styles.input, inputBase]}
                      value={pages}
                      onChangeText={setPages}
                      keyboardType="number-pad"
                      placeholder="20"
                      placeholderTextColor={c.mutedForeground}
                    />
                  </View>
                </View>
                <Text style={[styles.label, { color: c.mutedForeground }]}>
                  Okunan içerik
                </Text>
                <TextInput
                  style={[styles.input, styles.multiline, inputBase]}
                  value={content}
                  onChangeText={setContent}
                  placeholder="Hangi bölüm / konu"
                  placeholderTextColor={c.mutedForeground}
                  multiline
                />
              </View>
            ) : null}

            {habit.type === "technical" ? (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: c.mutedForeground }]}>
                  Konu
                </Text>
                <TextInput
                  style={[styles.input, inputBase]}
                  value={topic}
                  onChangeText={setTopic}
                  placeholder="Örn. React Query"
                  placeholderTextColor={c.mutedForeground}
                />
                <Text style={[styles.label, { color: c.mutedForeground }]}>
                  Süre (dk)
                </Text>
                <TextInput
                  style={[styles.input, inputBase]}
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="number-pad"
                  placeholder="45"
                  placeholderTextColor={c.mutedForeground}
                />
              </View>
            ) : null}

            {habit.type === "worship" || habit.type === "generic" ? (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: c.mutedForeground }]}>
                  Kısa not (opsiyonel)
                </Text>
                <TextInput
                  style={[styles.input, styles.multiline, inputBase]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Bir cümlelik not"
                  placeholderTextColor={c.mutedForeground}
                  multiline
                />
              </View>
            ) : null}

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
                onPress={handleSave}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: c.primary,
                    borderRadius: c.radius,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.btnText, { color: c.primaryForeground }]}
                >
                  Kaydet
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
  sheet: {
    maxHeight: "90%",
    paddingTop: 8,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#9CA3AF",
    alignSelf: "center",
    marginBottom: 8,
    opacity: 0.4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  doneToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  doneLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  fieldGroup: { gap: 8, marginBottom: 16 },
  row2: { flexDirection: "row", gap: 12 },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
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
