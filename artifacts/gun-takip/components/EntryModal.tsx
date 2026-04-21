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
import type {
  FieldValue,
  Habit,
  HabitEntry,
  HabitField,
} from "@/types/habit";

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
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [note, setNote] = useState("");

  useEffect(() => {
    if (visible) {
      setDone(initial?.done ?? true);
      setValues(initial?.values ?? {});
      setNote(initial?.note ?? "");
    }
  }, [visible, initial]);

  if (!habit) return null;

  const setVal = (id: string, v: FieldValue) =>
    setValues((prev) => ({ ...prev, [id]: v }));

  const handleSave = () => {
    const cleaned: Record<string, FieldValue> = {};
    for (const f of habit.fields) {
      const v = values[f.id];
      if (v === undefined || v === "" || v === null) continue;
      if (Array.isArray(v) && v.length === 0) continue;
      if (f.type === "number") {
        const n = typeof v === "number" ? v : parseFloat(String(v));
        if (!Number.isNaN(n) && n !== 0) cleaned[f.id] = n;
        else if (!Number.isNaN(n)) cleaned[f.id] = n;
        continue;
      }
      cleaned[f.id] = v;
    }
    const entry: HabitEntry = {
      done,
      values: Object.keys(cleaned).length > 0 ? cleaned : undefined,
    };
    if (note.trim()) entry.note = note.trim();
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

            {habit.fields.map((field) => (
              <FieldInput
                key={field.id}
                field={field}
                value={values[field.id]}
                onChange={(v) => setVal(field.id, v)}
                color={habit.color}
              />
            ))}

            {habit.hasDailyNote ? (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: c.mutedForeground }]}>
                  Günlük not
                </Text>
                <TextInput
                  style={[styles.input, styles.multiline, inputBase]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Bugün için kısa bir not"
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
                <Text style={[styles.btnText, { color: c.primaryForeground }]}>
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

function FieldInput({
  field,
  value,
  onChange,
  color,
}: {
  field: HabitField;
  value: FieldValue | undefined;
  onChange: (v: FieldValue) => void;
  color: string;
}) {
  const c = useColors();
  const inputBase = {
    backgroundColor: c.muted,
    color: c.foreground,
    borderColor: c.border,
    borderRadius: c.radius - 4,
  } as const;

  if (field.type === "number") {
    const text =
      value === undefined || value === null ? "" : String(value as number);
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: c.mutedForeground }]}>
          {field.label}
          {field.unit ? ` (${field.unit})` : ""}
        </Text>
        <TextInput
          style={[styles.input, inputBase]}
          value={text}
          onChangeText={(t) => {
            const cleaned = t.replace(/[^0-9.,]/g, "").replace(",", ".");
            if (cleaned === "") onChange("" as any);
            else {
              const n = parseFloat(cleaned);
              if (!Number.isNaN(n)) onChange(n);
              else onChange(cleaned as any);
            }
          }}
          keyboardType="number-pad"
          placeholder={field.placeholder ?? "0"}
          placeholderTextColor={c.mutedForeground}
        />
      </View>
    );
  }

  if (field.type === "text") {
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: c.mutedForeground }]}>
          {field.label}
        </Text>
        <TextInput
          style={[styles.input, inputBase]}
          value={(value as string) ?? ""}
          onChangeText={onChange}
          placeholder={field.placeholder}
          placeholderTextColor={c.mutedForeground}
        />
      </View>
    );
  }

  if (field.type === "longText") {
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: c.mutedForeground }]}>
          {field.label}
        </Text>
        <TextInput
          style={[styles.input, styles.multiline, inputBase]}
          value={(value as string) ?? ""}
          onChangeText={onChange}
          placeholder={field.placeholder}
          placeholderTextColor={c.mutedForeground}
          multiline
        />
      </View>
    );
  }

  if (field.type === "checkbox") {
    const checked = !!value;
    return (
      <Pressable
        onPress={() => onChange(!checked)}
        style={[
          styles.checkboxRow,
          {
            borderColor: checked ? color : c.border,
            backgroundColor: checked ? color + "12" : "transparent",
            borderRadius: c.radius - 4,
          },
        ]}
      >
        <View
          style={[
            styles.smallCheck,
            {
              borderColor: checked ? color : c.border,
              backgroundColor: checked ? color : "transparent",
            },
          ]}
        >
          {checked ? <Feather name="check" size={14} color="#fff" /> : null}
        </View>
        <Text style={[styles.checkboxLabel, { color: c.foreground }]}>
          {field.label}
        </Text>
      </Pressable>
    );
  }

  if (field.type === "checklist") {
    const arr = Array.isArray(value) ? (value as string[]) : [];
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: c.mutedForeground }]}>
          {field.label}
        </Text>
        <View style={{ gap: 6 }}>
          {(field.options ?? []).map((opt) => {
            const checked = arr.includes(opt);
            return (
              <Pressable
                key={opt}
                onPress={() => {
                  const next = checked
                    ? arr.filter((x) => x !== opt)
                    : [...arr, opt];
                  onChange(next);
                }}
                style={[
                  styles.checkboxRow,
                  {
                    borderColor: checked ? color : c.border,
                    backgroundColor: checked ? color + "12" : "transparent",
                    borderRadius: c.radius - 4,
                  },
                ]}
              >
                <View
                  style={[
                    styles.smallCheck,
                    {
                      borderColor: checked ? color : c.border,
                      backgroundColor: checked ? color : "transparent",
                    },
                  ]}
                >
                  {checked ? (
                    <Feather name="check" size={14} color="#fff" />
                  ) : null}
                </View>
                <Text style={[styles.checkboxLabel, { color: c.foreground }]}>
                  {opt}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  if (field.type === "slider") {
    const max = field.max ?? 5;
    const cur = typeof value === "number" ? (value as number) : 0;
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: c.mutedForeground }]}>
          {field.label}
          {cur > 0 ? `  ·  ${cur}/${max}` : ""}
        </Text>
        <View style={styles.sliderRow}>
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
            const active = cur >= n;
            return (
              <Pressable
                key={n}
                onPress={() => onChange(cur === n ? 0 : n)}
                style={[
                  styles.sliderDot,
                  {
                    backgroundColor: active ? color : c.muted,
                    borderColor: active ? color : c.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sliderDotText,
                    { color: active ? "#fff" : c.mutedForeground },
                  ]}
                >
                  {n}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return null;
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
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  smallCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  sliderRow: { flexDirection: "row", gap: 8 },
  sliderDot: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sliderDotText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  actions: { flexDirection: "row", gap: 12, marginTop: 8 },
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
