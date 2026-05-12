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
  COLOR_OPTION_GROUPS,
  COLOR_OPTIONS,
  FIELD_TYPE_ICONS,
  FIELD_TYPE_LABELS,
  HABIT_TEMPLATES,
  ICON_OPTIONS,
  genId,
} from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import type { FieldType, Habit, HabitField, IconName } from "@/types/habit";

interface Props {
  visible: boolean;
  initial?: Habit | null;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    icon: IconName;
    color: string;
    fields: HabitField[];
    hasDailyNote: boolean;
  }) => void;
  onDelete?: () => void;
}

const FIELD_TYPES: FieldType[] = [
  "number",
  "text",
  "longText",
  "checkbox",
  "checklist",
  "slider",
];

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
  const [icon, setIcon] = useState<IconName>("check-circle");
  const [color, setColor] = useState<string>(COLOR_OPTIONS[0] ?? "#0F766E");
  const [fields, setFields] = useState<HabitField[]>([]);
  const [hasDailyNote, setHasDailyNote] = useState(true);

  const [editingField, setEditingField] = useState<HabitField | null>(null);
  const [isNewField, setIsNewField] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle(initial?.title ?? "");
      setIcon(initial?.icon ?? "check-circle");
      setColor(initial?.color ?? COLOR_OPTIONS[0] ?? "#0F766E");
      setFields(initial?.fields ?? []);
      setHasDailyNote(initial?.hasDailyNote ?? true);
      setEditingField(null);
      setIsNewField(false);
      setConfirmDelete(false);
    }
  }, [visible, initial]);

  const applyTemplate = (key: string) => {
    const tpl = HABIT_TEMPLATES.find((t) => t.key === key);
    if (!tpl) return;
    if (!title.trim() && tpl.title) setTitle(tpl.title);
    setIcon(tpl.icon);
    setColor(tpl.color);
    setFields(tpl.fields.map((f) => ({ ...f, id: genId("f-") })));
    setHasDailyNote(tpl.hasDailyNote ?? true);
  };

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), icon, color, fields, hasDailyNote });
  };

  const startAddField = () => {
    setEditingField({
      id: genId("f-"),
      label: "",
      type: "number",
    });
    setIsNewField(true);
  };

  const startEditField = (f: HabitField) => {
    setEditingField({ ...f });
    setIsNewField(false);
  };

  const saveField = (f: HabitField) => {
    if (!f.label.trim()) return;
    setFields((prev) => {
      const exists = prev.some((x) => x.id === f.id);
      if (exists) return prev.map((x) => (x.id === f.id ? f : x));
      return [...prev, f];
    });
    setEditingField(null);
    setIsNewField(false);
  };

  const removeField = (id: string) => {
    setFields((prev) => prev.filter((x) => x.id !== id));
    setEditingField(null);
  };

  const moveField = (id: string, dir: -1 | 1) => {
    setFields((prev) => {
      const idx = prev.findIndex((x) => x.id === id);
      if (idx < 0) return prev;
      const next = idx + dir;
      if (next < 0 || next >= prev.length) return prev;
      const clone = [...prev];
      const tmp = clone[idx]!;
      clone[idx] = clone[next]!;
      clone[next] = tmp;
      return clone;
    });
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
          {editingField ? (
            <FieldForm
              field={editingField}
              isNew={isNewField}
              onCancel={() => {
                setEditingField(null);
                setIsNewField(false);
              }}
              onSave={saveField}
              onDelete={
                isNewField ? undefined : () => removeField(editingField.id)
              }
            />
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4 }}
            >
              <Text style={[styles.title, { color: c.foreground }]}>
                {initial ? "Maddeyi düzenle" : "Yeni madde"}
              </Text>

              {!initial ? (
                <>
                  <Text
                    style={[styles.label, { color: c.mutedForeground }]}
                  >
                    Şablon
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8, paddingRight: 20 }}
                    style={{ marginHorizontal: -20, paddingHorizontal: 20 }}
                  >
                    {HABIT_TEMPLATES.map((t) => (
                      <Pressable
                        key={t.key}
                        onPress={() => applyTemplate(t.key)}
                        style={[
                          styles.tplChip,
                          { backgroundColor: c.muted, borderRadius: 12 },
                        ]}
                      >
                        <View
                          style={[
                            styles.tplIcon,
                            { backgroundColor: t.color + "1A" },
                          ]}
                        >
                          <Feather
                            name={t.icon as any}
                            size={16}
                            color={t.color}
                          />
                        </View>
                        <Text
                          style={[styles.tplLabel, { color: c.foreground }]}
                        >
                          {t.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}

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
                          backgroundColor: active
                            ? color + "1A"
                            : "transparent",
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
              <View
                style={[
                  styles.selectedColorCard,
                  {
                    backgroundColor: color + "14",
                    borderColor: color + "28",
                    borderRadius: c.radius - 4,
                  },
                ]}
              >
                <View
                  style={[
                    styles.selectedColorSwatch,
                    { backgroundColor: color, borderColor: c.background },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.selectedColorTitle, { color: c.foreground }]}
                  >
                    Seçili ton
                  </Text>
                  <Text
                    style={[
                      styles.selectedColorValue,
                      { color: c.mutedForeground },
                    ]}
                  >
                    {color}
                  </Text>
                </View>
              </View>

              <View style={styles.colorGroups}>
                {COLOR_OPTION_GROUPS.map((group) => (
                  <View key={group.label} style={styles.colorGroup}>
                    <Text
                      style={[
                        styles.colorGroupLabel,
                        { color: c.mutedForeground },
                      ]}
                    >
                      {group.label}
                    </Text>
                    <View style={styles.colorRow}>
                      {group.values.map((col) => {
                        const active = color === col;
                        return (
                          <Pressable
                            key={col}
                            onPress={() => setColor(col)}
                            style={[
                              styles.colorDot,
                              {
                                backgroundColor: col,
                                borderColor: active ? c.foreground : c.background,
                                transform: [{ scale: active ? 1.06 : 1 }],
                              },
                            ]}
                          >
                            {active ? (
                              <Feather
                                name="check"
                                size={14}
                                color="#FFFFFF"
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.fieldsHeader}>
                <Text style={[styles.label, { color: c.mutedForeground, marginTop: 0 }]}>
                  Alanlar
                </Text>
                <Pressable
                  onPress={startAddField}
                  style={({ pressed }) => [
                    styles.addFieldBtn,
                    {
                      backgroundColor: c.muted,
                      borderRadius: 10,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Feather name="plus" size={14} color={c.foreground} />
                  <Text
                    style={[styles.addFieldText, { color: c.foreground }]}
                  >
                    Alan ekle
                  </Text>
                </Pressable>
              </View>

              {fields.length === 0 ? (
                <Text
                  style={[
                    styles.emptyHint,
                    {
                      color: c.mutedForeground,
                      borderColor: c.border,
                      borderRadius: c.radius - 4,
                    },
                  ]}
                >
                  Bu maddeye süre, sayfa, çoklu onay, 1-5 seviye gibi alanlar
                  ekleyebilirsin. Tamamlama anında bu alanlara kısa veri
                  girersin.
                </Text>
              ) : (
                <View style={{ gap: 8 }}>
                  {fields.map((f, idx) => (
                    <View
                      key={f.id}
                      style={[
                        styles.fieldRow,
                        {
                          backgroundColor: c.card,
                          borderColor: c.border,
                          borderRadius: c.radius - 4,
                        },
                      ]}
                    >
                      <Feather
                        name={FIELD_TYPE_ICONS[f.type] as any}
                        size={16}
                        color={c.mutedForeground}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.fieldRowLabel,
                            { color: c.foreground },
                          ]}
                          numberOfLines={1}
                        >
                          {f.label || "(isimsiz)"}
                        </Text>
                        <Text
                          style={[
                            styles.fieldRowMeta,
                            { color: c.mutedForeground },
                          ]}
                          numberOfLines={1}
                        >
                          {fieldMetaText(f)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => moveField(f.id, -1)}
                        disabled={idx === 0}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.iconBtn,
                          {
                            opacity: idx === 0 ? 0.25 : pressed ? 0.5 : 1,
                          },
                        ]}
                      >
                        <Feather
                          name="chevron-up"
                          size={18}
                          color={c.mutedForeground}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => moveField(f.id, 1)}
                        disabled={idx === fields.length - 1}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.iconBtn,
                          {
                            opacity:
                              idx === fields.length - 1
                                ? 0.25
                                : pressed
                                  ? 0.5
                                  : 1,
                          },
                        ]}
                      >
                        <Feather
                          name="chevron-down"
                          size={18}
                          color={c.mutedForeground}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => startEditField(f)}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.iconBtn,
                          { opacity: pressed ? 0.5 : 1 },
                        ]}
                      >
                        <Feather
                          name="edit-2"
                          size={16}
                          color={c.mutedForeground}
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              <Pressable
                onPress={() => setHasDailyNote((v) => !v)}
                style={[
                  styles.toggleRow,
                  {
                    borderColor: c.border,
                    borderRadius: c.radius - 4,
                    marginTop: 16,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.toggleTitle, { color: c.foreground }]}>
                    Günlük not alanı
                  </Text>
                  <Text
                    style={[
                      styles.toggleSub,
                      { color: c.mutedForeground },
                    ]}
                  >
                    Tamamlama ekranında her güne kısa bir not yazabilirsin
                  </Text>
                </View>
                <View
                  style={[
                    styles.switch,
                    {
                      backgroundColor: hasDailyNote ? c.primary : c.muted,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.switchKnob,
                      {
                        transform: [{ translateX: hasDailyNote ? 18 : 2 }],
                        backgroundColor: "#fff",
                      },
                    ]}
                  />
                </View>
              </Pressable>

              {confirmDelete ? (
                <View
                  style={[
                    styles.confirmBox,
                    { backgroundColor: c.destructive + "15", borderColor: c.destructive + "40", borderRadius: c.radius },
                  ]}
                >
                  <Feather name="alert-triangle" size={16} color={c.destructive} />
                  <Text style={[styles.confirmText, { color: c.destructive }]}>
                    Bu madde silinsin mi? Geçmiş veriler de silinir.
                  </Text>
                  <View style={styles.confirmActions}>
                    <Pressable
                      onPress={() => setConfirmDelete(false)}
                      style={({ pressed }) => [
                        styles.secondaryBtn,
                        { borderColor: c.border, borderRadius: c.radius, opacity: pressed ? 0.7 : 1 },
                      ]}
                    >
                      <Text style={[styles.btnText, { color: c.foreground }]}>Vazgeç</Text>
                    </Pressable>
                    <Pressable
                      onPress={onDelete}
                      style={({ pressed }) => [
                        styles.primaryBtn,
                        { backgroundColor: c.destructive, borderRadius: c.radius, opacity: pressed ? 0.8 : 1 },
                      ]}
                    >
                      <Text style={[styles.btnText, { color: "#fff" }]}>Evet, Sil</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.actions}>
                  {onDelete ? (
                    <Pressable
                      onPress={() => setConfirmDelete(true)}
                      style={({ pressed }) => [
                        styles.secondaryBtn,
                        { borderColor: c.border, borderRadius: c.radius, opacity: pressed ? 0.7 : 1 },
                      ]}
                    >
                      <Feather name="trash-2" size={16} color={c.destructive} />
                      <Text style={[styles.btnText, { color: c.destructive }]}>Sil</Text>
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
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function fieldMetaText(f: HabitField): string {
  const parts: string[] = [FIELD_TYPE_LABELS[f.type]];
  if (f.type === "number" && f.unit) parts.push(f.unit);
  if (f.type === "checklist") parts.push(`${(f.options ?? []).length} seçenek`);
  if (f.type === "slider") parts.push(`1-${f.max ?? 5}`);
  return parts.join(" · ");
}

function FieldForm({
  field,
  isNew,
  onCancel,
  onSave,
  onDelete,
}: {
  field: HabitField;
  isNew: boolean;
  onCancel: () => void;
  onSave: (f: HabitField) => void;
  onDelete?: () => void;
}) {
  const c = useColors();
  const [label, setLabel] = useState(field.label);
  const [type, setType] = useState<FieldType>(field.type);
  const [unit, setUnit] = useState(field.unit ?? "");
  const [optionsText, setOptionsText] = useState(
    (field.options ?? []).join(", "),
  );
  const [maxText, setMaxText] = useState(String(field.max ?? 5));

  const inputStyle = {
    backgroundColor: c.muted,
    color: c.foreground,
    borderColor: c.border,
    borderRadius: c.radius - 4,
  };

  const submit = () => {
    if (!label.trim()) return;
    const out: HabitField = { id: field.id, label: label.trim(), type };
    if (type === "number" && unit.trim()) out.unit = unit.trim();
    if (type === "checklist") {
      const opts = optionsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      out.options = opts.length > 0 ? opts : ["Seçenek 1"];
    }
    if (type === "slider") {
      const n = parseInt(maxText, 10);
      out.max = !Number.isNaN(n) && n >= 2 && n <= 10 ? n : 5;
    }
    onSave(out);
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4 }}
    >
      <View style={styles.fieldFormHeader}>
        <Pressable onPress={onCancel} hitSlop={8}>
          <Feather name="chevron-left" size={22} color={c.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: c.foreground, marginBottom: 0 }]}>
          {isNew ? "Alan ekle" : "Alanı düzenle"}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      <Text style={[styles.label, { color: c.mutedForeground }]}>İsim</Text>
      <TextInput
        style={[styles.input, inputStyle]}
        value={label}
        onChangeText={setLabel}
        placeholder="Örn. Süre"
        placeholderTextColor={c.mutedForeground}
      />

      <Text style={[styles.label, { color: c.mutedForeground }]}>Tip</Text>
      <View style={styles.typeGrid}>
        {FIELD_TYPES.map((t) => {
          const active = type === t;
          return (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              style={[
                styles.typeCard,
                {
                  backgroundColor: active ? c.primary : c.card,
                  borderColor: active ? c.primary : c.border,
                  borderRadius: c.radius - 4,
                },
              ]}
            >
              <Feather
                name={FIELD_TYPE_ICONS[t] as any}
                size={16}
                color={active ? c.primaryForeground : c.foreground}
              />
              <Text
                style={[
                  styles.typeCardText,
                  { color: active ? c.primaryForeground : c.foreground },
                ]}
              >
                {FIELD_TYPE_LABELS[t]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {type === "number" ? (
        <>
          <Text style={[styles.label, { color: c.mutedForeground }]}>
            Birim (opsiyonel)
          </Text>
          <TextInput
            style={[styles.input, inputStyle]}
            value={unit}
            onChangeText={setUnit}
            placeholder="dk, sayfa, km..."
            placeholderTextColor={c.mutedForeground}
          />
        </>
      ) : null}

      {type === "checklist" ? (
        <>
          <Text style={[styles.label, { color: c.mutedForeground }]}>
            Seçenekler (virgülle ayır)
          </Text>
          <TextInput
            style={[styles.input, styles.multiline, inputStyle]}
            value={optionsText}
            onChangeText={setOptionsText}
            placeholder="Sabah, Öğle, İkindi, Akşam, Yatsı"
            placeholderTextColor={c.mutedForeground}
            multiline
          />
        </>
      ) : null}

      {type === "slider" ? (
        <>
          <Text style={[styles.label, { color: c.mutedForeground }]}>
            En yüksek değer (2-10)
          </Text>
          <TextInput
            style={[styles.input, inputStyle]}
            value={maxText}
            onChangeText={setMaxText}
            keyboardType="number-pad"
            placeholder="5"
            placeholderTextColor={c.mutedForeground}
          />
        </>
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
            <Text style={[styles.btnText, { color: c.destructive }]}>Sil</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={submit}
          disabled={!label.trim()}
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: c.primary,
              borderRadius: c.radius,
              opacity: !label.trim() ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[styles.btnText, { color: c.primaryForeground }]}>
            Kaydet
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  backdropPress: { ...StyleSheet.absoluteFillObject },
  sheet: { maxHeight: "94%", paddingTop: 8 },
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
    marginBottom: 8,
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
  multiline: { minHeight: 70, textAlignVertical: "top" },
  tplChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tplIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  tplLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  iconCell: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  selectedColorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  selectedColorSwatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
  },
  selectedColorTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  selectedColorValue: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  colorGroups: {
    gap: 12,
    marginTop: 12,
  },
  colorGroup: {
    gap: 8,
  },
  colorGroupLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldsHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 8,
  },
  addFieldBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addFieldText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  emptyHint: {
    borderWidth: 1,
    borderStyle: "dashed",
    padding: 12,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  fieldRowLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  fieldRowMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  iconBtn: { padding: 4 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  toggleTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  toggleSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
    lineHeight: 16,
  },
  switch: {
    width: 38,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
  },
  switchKnob: {
    width: 18,
    height: 18,
    borderRadius: 9,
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
  confirmBox: {
    marginTop: 24,
    padding: 14,
    gap: 10,
    borderWidth: 1,
  },
  confirmText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  fieldFormHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    minWidth: "48%",
  },
  typeCardText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
