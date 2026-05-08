import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useHabits } from "@/contexts/HabitContext";
import { useColors } from "@/hooks/useColors";
import type { AppState, ProfileMeta } from "@/types/habit";

interface Props {
  visible: boolean;
  onClose: () => void;
}

type Mode = "home" | "import" | "rename" | "newProfile";

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

function stateStats(data: AppState) {
  const habits = data.habits?.filter((h) => !h.archived).length ?? 0;
  const days = Object.keys(data.plans ?? {}).filter(
    (k) => (data.plans[k]?.habitIds?.length ?? 0) > 0,
  ).length;
  return { habits, days };
}

export function DataManagementSheet({ visible, onClose }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const {
    state,
    profiles,
    activeProfileId,
    switchProfile,
    createProfile,
    deleteProfile,
    renameProfile,
    exportData,
  } = useHabits();

  const [mode, setMode] = useState<Mode>("home");
  const [loading, setLoading] = useState(false);

  // Import state
  const [importJson, setImportJson] = useState("");
  const [importName, setImportName] = useState("");
  const [importError, setImportError] = useState("");
  const [importPreview, setImportPreview] = useState<{
    habits: number;
    days: number;
  } | null>(null);

  // Rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // New blank profile state
  const [newProfileName, setNewProfileName] = useState("");

  function reset() {
    setMode("home");
    setImportJson("");
    setImportName("");
    setImportError("");
    setImportPreview(null);
    setRenamingId(null);
    setRenameValue("");
    setNewProfileName("");
    setLoading(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  // Validate JSON as a preview
  function parseImportJson(text: string) {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") return null;
      return stateStats(parsed as AppState);
    } catch {
      return null;
    }
  }

  function handleImportJsonChange(text: string) {
    setImportJson(text);
    setImportError("");
    if (text.trim().length > 10) {
      const preview = parseImportJson(text.trim());
      setImportPreview(preview);
    } else {
      setImportPreview(null);
    }
  }

  function handleWebFileImport() {
    if (typeof document === "undefined") return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      if (!importName) setImportName(file.name.replace(/\.json$/i, ""));
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        if (text) handleImportJsonChange(text);
      };
      reader.readAsText(file);
    };
    input.click();
  }

  async function handleImportConfirm() {
    const trimmed = importJson.trim();
    if (!trimmed) {
      setImportError("JSON giriniz.");
      return;
    }
    let parsed: AppState;
    try {
      parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.habits)) {
        throw new Error("invalid");
      }
    } catch {
      setImportError("Geçersiz veri formatı. Lütfen geçerli bir yedek dosyası seçin.");
      return;
    }
    setLoading(true);
    try {
      const profile = await createProfile(
        importName.trim() || "İçe Aktarılan Profil",
        parsed,
      );
      await switchProfile(profile.id);
      reset();
      onClose();
    } catch {
      setImportError("Profil oluşturulamadı.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateBlankProfile() {
    if (!newProfileName.trim()) return;
    setLoading(true);
    try {
      const profile = await createProfile(newProfileName.trim());
      await switchProfile(profile.id);
      reset();
      onClose();
    } catch {
      Alert.alert("Hata", "Profil oluşturulamadı.");
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    const json = exportData();
    if (Platform.OS === "web") {
      try {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const active = profiles.find((p) => p.id === activeProfileId);
        a.href = url;
        a.download = `gun-takip-${(active?.name ?? "yedek").replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch {
        Alert.alert("Hata", "Dışa aktarma başarısız.");
      }
    } else {
      try {
        const active = profiles.find((p) => p.id === activeProfileId);
        await Share.share({
          title: `Boş Duranı Allah Sevmez — ${active?.name ?? "Yedek"}`,
          message: json,
        });
      } catch {
        Alert.alert("Hata", "Paylaşım başarısız.");
      }
    }
  }

  function handleRenameOpen(profile: ProfileMeta) {
    setRenamingId(profile.id);
    setRenameValue(profile.name);
    setMode("rename");
  }

  function handleRenameConfirm() {
    if (renamingId && renameValue.trim()) {
      renameProfile(renamingId, renameValue.trim());
    }
    setMode("home");
  }

  async function handleDelete(p: ProfileMeta) {
    Alert.alert(
      `"${p.name}" Silinsin mi?`,
      "Bu profildeki tüm alışkanlık ve geçmiş veriler kalıcı olarak silinir.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              await deleteProfile(p.id);
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  }

  async function handleSwitch(p: ProfileMeta) {
    if (p.id === activeProfileId) return;
    setLoading(true);
    try {
      await switchProfile(p.id);
    } finally {
      setLoading(false);
    }
  }

  const activeProfile = profiles.find((p) => p.id === activeProfileId);
  const activeStats = stateStats(state);
  const otherProfiles = profiles.filter((p) => p.id !== activeProfileId);

  const sheetPb = Math.max(insets.bottom, 16) + 16;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropPress} onPress={handleClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: c.background,
              paddingBottom: sheetPb,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          <View style={styles.handle} />

          {/* ── HOME ── */}
          {mode === "home" && (
            <>
              <View style={styles.header}>
                <Feather name="database" size={18} color={c.primary} />
                <Text style={[styles.sheetTitle, { color: c.foreground }]}>
                  Veritabanı
                </Text>
                <Pressable
                  onPress={handleClose}
                  hitSlop={10}
                  style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}
                >
                  <Feather name="x" size={18} color={c.mutedForeground} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
              >
                {/* Active profile */}
                <Text style={[styles.sectionLabel, { color: c.mutedForeground }]}>
                  AKTİF PROFİL
                </Text>
                <View
                  style={[
                    styles.activeCard,
                    { backgroundColor: c.primary + "12", borderColor: c.primary + "40", borderRadius: c.radius },
                  ]}
                >
                  <View style={[styles.profileDot, { backgroundColor: c.primary }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.profileName, { color: c.foreground }]}>
                      {activeProfile?.name ?? "—"}
                    </Text>
                    <Text style={[styles.profileMeta, { color: c.mutedForeground }]}>
                      {activeStats.habits} alışkanlık · {activeStats.days} gün kaydı
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => activeProfile && handleRenameOpen(activeProfile)}
                    hitSlop={10}
                    style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.5 : 1 }]}
                  >
                    <Feather name="edit-2" size={16} color={c.mutedForeground} />
                  </Pressable>
                </View>

                {/* Action row */}
                <View style={styles.actionRow}>
                  <ActionBtn
                    icon="upload"
                    label="Dışa Aktar"
                    color={c.primary}
                    bg={c.primary + "15"}
                    onPress={handleExport}
                  />
                  <ActionBtn
                    icon="download"
                    label="JSON Yükle"
                    color={c.accent}
                    bg={c.accent + "15"}
                    onPress={() => setMode("import")}
                  />
                  <ActionBtn
                    icon="plus"
                    label="Yeni Profil"
                    color={c.success}
                    bg={c.success + "15"}
                    onPress={() => setMode("newProfile")}
                  />
                </View>

                {/* Other profiles */}
                {otherProfiles.length > 0 && (
                  <>
                    <Text style={[styles.sectionLabel, { color: c.mutedForeground, marginTop: 20 }]}>
                      DİĞER PROFİLLER
                    </Text>
                    <View style={{ gap: 8 }}>
                      {otherProfiles.map((p) => {
                        return (
                          <ProfileRow
                            key={p.id}
                            profile={p}
                            onSwitch={() => handleSwitch(p)}
                            onRename={() => handleRenameOpen(p)}
                            onDelete={() => handleDelete(p)}
                          />
                        );
                      })}
                    </View>
                  </>
                )}

                <View style={[styles.infoBox, { backgroundColor: c.muted, borderRadius: c.radius - 4 }]}>
                  <Feather name="info" size={14} color={c.mutedForeground} />
                  <Text style={[styles.infoText, { color: c.mutedForeground }]}>
                    Her profil bağımsız bir veritabanıdır. Veriler otomatik kaydedilir.
                    "JSON Yükle" ile içe aktarılan veri yeni bir profil olarak eklenir.
                  </Text>
                </View>
              </ScrollView>

              {loading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator color={c.primary} />
                </View>
              )}
            </>
          )}

          {/* ── IMPORT ── */}
          {mode === "import" && (
            <>
              <View style={styles.header}>
                <Pressable onPress={() => setMode("home")} hitSlop={10} style={styles.backBtn}>
                  <Feather name="arrow-left" size={20} color={c.foreground} />
                </Pressable>
                <Text style={[styles.sheetTitle, { color: c.foreground }]}>
                  JSON'dan Profil Oluştur
                </Text>
                <Pressable onPress={handleClose} hitSlop={10} style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}>
                  <Feather name="x" size={18} color={c.mutedForeground} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>PROFİL ADI</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border, borderRadius: c.radius - 4 }]}
                  value={importName}
                  onChangeText={setImportName}
                  placeholder="Örn. Yedek Ocak 2026"
                  placeholderTextColor={c.mutedForeground}
                />

                <Text style={[styles.fieldLabel, { color: c.mutedForeground, marginTop: 16 }]}>JSON VERİSİ</Text>

                {Platform.OS === "web" && (
                  <Pressable
                    onPress={handleWebFileImport}
                    style={({ pressed }) => [
                      styles.filePickerBtn,
                      { borderColor: c.border, borderRadius: c.radius - 4, backgroundColor: c.card, opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <Feather name="file" size={16} color={c.mutedForeground} />
                    <Text style={[styles.filePickerText, { color: c.mutedForeground }]}>
                      {importJson ? "Farklı dosya seç" : "JSON dosyası seç"}
                    </Text>
                  </Pressable>
                )}

                <TextInput
                  style={[
                    styles.jsonInput,
                    {
                      backgroundColor: c.muted,
                      color: c.foreground,
                      borderColor: importError ? c.destructive : c.border,
                      borderRadius: c.radius - 4,
                    },
                  ]}
                  value={importJson}
                  onChangeText={handleImportJsonChange}
                  placeholder='{"habits":[...],"plans":{...}}'
                  placeholderTextColor={c.mutedForeground}
                  multiline
                  autoCorrect={false}
                  autoCapitalize="none"
                />

                {importPreview && !importError && (
                  <View style={[styles.previewBox, { backgroundColor: c.successSoft, borderRadius: c.radius - 4 }]}>
                    <Feather name="check-circle" size={14} color={c.success} />
                    <Text style={[styles.previewText, { color: c.success }]}>
                      {importPreview.habits} alışkanlık · {importPreview.days} gün verisi bulundu
                    </Text>
                  </View>
                )}

                {importError ? (
                  <Text style={[styles.errorText, { color: c.destructive }]}>
                    {importError}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleImportConfirm}
                  disabled={!importJson.trim() || loading}
                  style={({ pressed }) => [
                    styles.confirmBtn,
                    {
                      backgroundColor: importJson.trim() ? c.primary : c.muted,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator color={c.primaryForeground} />
                  ) : (
                    <Text style={[styles.confirmText, { color: importJson.trim() ? c.primaryForeground : c.mutedForeground }]}>
                      Profil Oluştur ve Geç
                    </Text>
                  )}
                </Pressable>
              </ScrollView>
            </>
          )}

          {/* ── NEW BLANK PROFILE ── */}
          {mode === "newProfile" && (
            <>
              <View style={styles.header}>
                <Pressable onPress={() => setMode("home")} hitSlop={10} style={styles.backBtn}>
                  <Feather name="arrow-left" size={20} color={c.foreground} />
                </Pressable>
                <Text style={[styles.sheetTitle, { color: c.foreground }]}>
                  Yeni Profil
                </Text>
                <Pressable onPress={handleClose} hitSlop={10} style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}>
                  <Feather name="x" size={18} color={c.mutedForeground} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>PROFİL ADI</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border, borderRadius: c.radius - 4 }]}
                  value={newProfileName}
                  onChangeText={setNewProfileName}
                  placeholder="Örn. İş Rutinleri"
                  placeholderTextColor={c.mutedForeground}
                  autoFocus
                />

                <Text style={[styles.fieldDesc, { color: c.mutedForeground }]}>
                  Boş bir profil oluşturulacak. İstersen varsayılan alışkanlıklar ile başlar.
                </Text>

                <Pressable
                  onPress={handleCreateBlankProfile}
                  disabled={!newProfileName.trim() || loading}
                  style={({ pressed }) => [
                    styles.confirmBtn,
                    {
                      backgroundColor: newProfileName.trim() ? c.primary : c.muted,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator color={c.primaryForeground} />
                  ) : (
                    <Text style={[styles.confirmText, { color: newProfileName.trim() ? c.primaryForeground : c.mutedForeground }]}>
                      Oluştur ve Geç
                    </Text>
                  )}
                </Pressable>
              </ScrollView>
            </>
          )}

          {/* ── RENAME ── */}
          {mode === "rename" && (
            <>
              <View style={styles.header}>
                <Pressable onPress={() => setMode("home")} hitSlop={10} style={styles.backBtn}>
                  <Feather name="arrow-left" size={20} color={c.foreground} />
                </Pressable>
                <Text style={[styles.sheetTitle, { color: c.foreground }]}>
                  Profili Yeniden Adlandır
                </Text>
                <Pressable onPress={handleClose} hitSlop={10} style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}>
                  <Feather name="x" size={18} color={c.mutedForeground} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <TextInput
                  style={[styles.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border, borderRadius: c.radius - 4 }]}
                  value={renameValue}
                  onChangeText={setRenameValue}
                  autoFocus
                  selectTextOnFocus
                />
                <Pressable
                  onPress={handleRenameConfirm}
                  disabled={!renameValue.trim()}
                  style={({ pressed }) => [
                    styles.confirmBtn,
                    {
                      backgroundColor: renameValue.trim() ? c.primary : c.muted,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.confirmText, { color: renameValue.trim() ? c.primaryForeground : c.mutedForeground }]}>
                    Kaydet
                  </Text>
                </Pressable>
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

function ActionBtn({
  icon,
  label,
  color,
  bg,
  onPress,
}: {
  icon: string;
  label: string;
  color: string;
  bg: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        actionStyles.btn,
        { backgroundColor: bg, opacity: pressed ? 0.75 : 1 },
      ]}
    >
      <Feather name={icon as any} size={20} color={color} />
      <Text style={[actionStyles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

function ProfileRow({
  profile,
  onSwitch,
  onRename,
  onDelete,
}: {
  profile: ProfileMeta;
  onSwitch: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const c = useColors();
  return (
    <View
      style={[
        profileRowStyles.row,
        { backgroundColor: c.card, borderColor: c.border, borderRadius: c.radius },
      ]}
    >
      <View style={[profileRowStyles.dot, { backgroundColor: c.mutedForeground + "50" }]} />
      <Pressable onPress={onSwitch} style={{ flex: 1 }}>
        <Text style={[profileRowStyles.name, { color: c.foreground }]}>
          {profile.name}
        </Text>
        <Text style={[profileRowStyles.meta, { color: c.mutedForeground }]}>
          Güncellendi: {formatDate(profile.updatedAt)}
        </Text>
      </Pressable>
      <Pressable onPress={onRename} hitSlop={8} style={({ pressed }) => [profileRowStyles.iconBtn, { opacity: pressed ? 0.5 : 1 }]}>
        <Feather name="edit-2" size={15} color={c.mutedForeground} />
      </Pressable>
      <Pressable onPress={onDelete} hitSlop={8} style={({ pressed }) => [profileRowStyles.iconBtn, { opacity: pressed ? 0.5 : 1 }]}>
        <Feather name="trash-2" size={15} color={c.destructive} />
      </Pressable>
      <Pressable
        onPress={onSwitch}
        style={({ pressed }) => [
          profileRowStyles.switchBtn,
          { backgroundColor: c.primary, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Text style={[profileRowStyles.switchText, { color: c.primaryForeground }]}>Geç</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  backdropPress: { ...StyleSheet.absoluteFillObject },
  sheet: { maxHeight: "90%", paddingTop: 8 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#9CA3AF",
    alignSelf: "center",
    marginBottom: 12,
    opacity: 0.4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 4,
    gap: 8,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold" },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  activeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  profileDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  profileName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  profileMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  iconBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  fieldDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  filePickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  filePickerText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  jsonInput: {
    borderWidth: 1,
    padding: 14,
    minHeight: 120,
    fontSize: 12,
    textAlignVertical: "top",
    fontFamily: "Inter_400Regular",
  },
  previewBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
  },
  previewText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  errorText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  confirmBtn: {
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  confirmText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.5)",
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});

const actionStyles = StyleSheet.create({
  btn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});

const profileRowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  name: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  meta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  iconBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  switchBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  switchText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
