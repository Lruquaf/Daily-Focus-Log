import { Feather } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import {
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

interface Props {
  visible: boolean;
  onClose: () => void;
}

type Mode = "menu" | "import";

export function DataManagementSheet({ visible, onClose }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { exportData, importData } = useHabits();
  const [mode, setMode] = useState<Mode>("menu");
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleClose() {
    setMode("menu");
    setImportText("");
    setImportError("");
    onClose();
  }

  async function handleExport() {
    const json = exportData();

    if (Platform.OS === "web") {
      try {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `gun-takip-yedek-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch {
        Alert.alert("Hata", "Dışa aktarma başarısız.");
      }
    } else {
      try {
        await Share.share({
          title: "Gün Takip Yedeği",
          message: json,
        });
      } catch {
        Alert.alert("Hata", "Paylaşım başarısız.");
      }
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
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        if (text) {
          setImportText(text);
          setMode("import");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  function handleImportConfirm() {
    setImportError("");
    const ok = importData(importText.trim());
    if (ok) {
      Alert.alert("Başarılı", "Veriler içe aktarıldı.");
      handleClose();
    } else {
      setImportError("Geçersiz veri formatı. Lütfen geçerli bir Gün Takip yedeği seçin.");
    }
  }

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
              paddingBottom: Math.max(insets.bottom, 16) + 16,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          <View style={styles.handle} />

          <View style={styles.header}>
            {mode === "import" ? (
              <Pressable onPress={() => setMode("menu")} hitSlop={10} style={styles.backBtn}>
                <Feather name="arrow-left" size={20} color={c.foreground} />
              </Pressable>
            ) : null}
            <Text style={[styles.title, { color: c.foreground }]}>
              {mode === "menu" ? "Veri Yönetimi" : "Veri İçe Aktar"}
            </Text>
            <Pressable onPress={handleClose} hitSlop={10} style={[styles.closeBtn, { backgroundColor: c.muted, borderRadius: 20 }]}>
              <Feather name="x" size={18} color={c.mutedForeground} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {mode === "menu" ? (
              <>
                <Text style={[styles.desc, { color: c.mutedForeground }]}>
                  Tüm alışkanlıklarını ve geçmiş kayıtlarını JSON formatında yedekleyebilir veya geri yükleyebilirsin.
                </Text>

                {/* Export */}
                <Pressable
                  onPress={handleExport}
                  style={({ pressed }) => [
                    styles.actionCard,
                    {
                      backgroundColor: c.card,
                      borderColor: c.border,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={[styles.actionIcon, { backgroundColor: c.primary + "20" }]}>
                    <Feather name="upload" size={22} color={c.primary} />
                  </View>
                  <View style={styles.actionBody}>
                    <Text style={[styles.actionTitle, { color: c.foreground }]}>
                      Dışa Aktar
                    </Text>
                    <Text style={[styles.actionSub, { color: c.mutedForeground }]}>
                      {Platform.OS === "web"
                        ? "JSON dosyasını indir"
                        : "JSON'u paylaş / kaydet"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={c.mutedForeground} />
                </Pressable>

                {/* Import */}
                <Pressable
                  onPress={() => {
                    if (Platform.OS === "web") {
                      handleWebFileImport();
                    } else {
                      setMode("import");
                    }
                  }}
                  style={({ pressed }) => [
                    styles.actionCard,
                    {
                      backgroundColor: c.card,
                      borderColor: c.border,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={[styles.actionIcon, { backgroundColor: c.accent + "20" }]}>
                    <Feather name="download" size={22} color={c.accent} />
                  </View>
                  <View style={styles.actionBody}>
                    <Text style={[styles.actionTitle, { color: c.foreground }]}>
                      İçe Aktar
                    </Text>
                    <Text style={[styles.actionSub, { color: c.mutedForeground }]}>
                      {Platform.OS === "web"
                        ? "JSON dosyası seç"
                        : "JSON yapıştır"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={c.mutedForeground} />
                </Pressable>

                <View style={[styles.warningBox, { backgroundColor: c.muted, borderRadius: c.radius - 4 }]}>
                  <Feather name="alert-triangle" size={14} color={c.accent} />
                  <Text style={[styles.warningText, { color: c.mutedForeground }]}>
                    İçe aktarma mevcut verilerin{" "}
                    <Text style={{ color: c.accent }}>üzerine yazar</Text>.
                    Önce dışa aktararak yedek al.
                  </Text>
                </View>
              </>
            ) : (
              <>
                <Text style={[styles.desc, { color: c.mutedForeground }]}>
                  Aşağıya Gün Takip yedek JSON'unu yapıştır.
                </Text>

                <TextInput
                  style={[
                    styles.jsonInput,
                    {
                      backgroundColor: c.muted,
                      color: c.foreground,
                      borderColor: importError ? c.destructive : c.border,
                      borderRadius: c.radius - 4,
                      fontFamily: "Inter_400Regular",
                    },
                  ]}
                  value={importText}
                  onChangeText={(t) => {
                    setImportText(t);
                    setImportError("");
                  }}
                  placeholder='{"habits":[...],"plans":{...}}'
                  placeholderTextColor={c.mutedForeground}
                  multiline
                  autoCorrect={false}
                  autoCapitalize="none"
                />

                {importError ? (
                  <Text style={[styles.errorText, { color: c.destructive }]}>
                    {importError}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleImportConfirm}
                  disabled={!importText.trim()}
                  style={({ pressed }) => [
                    styles.confirmBtn,
                    {
                      backgroundColor: importText.trim() ? c.primary : c.muted,
                      borderRadius: c.radius,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.confirmText,
                      { color: importText.trim() ? c.primaryForeground : c.mutedForeground },
                    ]}
                  >
                    İçe Aktar
                  </Text>
                </Pressable>
              </>
            )}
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
  sheet: { maxHeight: "80%", paddingTop: 8 },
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
  title: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold" },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  desc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBody: { flex: 1 },
  actionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  actionSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    marginTop: 4,
  },
  warningText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  jsonInput: {
    borderWidth: 1,
    padding: 14,
    minHeight: 160,
    fontSize: 12,
    textAlignVertical: "top",
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  confirmBtn: {
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  confirmText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
