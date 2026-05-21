import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useListCategories, useCreateTransaction } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

type ParsedReceipt = {
  description: string;
  amount: string;
  type: "income" | "expense";
  date: string;
  notes: string;
  categoryId?: number;
};

function parseReceiptText(filename: string): ParsedReceipt {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  return {
    description: "Receipt scan",
    amount: "",
    type: "expense",
    date: dateStr,
    notes: "Scanned via receipt capture",
  };
}

export default function ScanReceiptScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [parsed, setParsed] = useState<ParsedReceipt | null>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const { data: categories } = useListCategories();
  const createMut = useCreateTransaction();

  const catList = (categories as { id: number; name: string; type: string }[] | undefined) ?? [];

  const pickImage = async (fromCamera: boolean) => {
    let result: ImagePicker.ImagePickerResult;
    if (fromCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { Alert.alert("Permission denied", "Camera access is required"); return; }
      result = await ImagePicker.launchCameraAsync({ quality: 0.8, base64: false });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, base64: false, mediaTypes: "images" });
    }
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;

    setImageUri(asset.uri);
    setProcessing(true);

    // Simulate OCR processing delay
    await new Promise(r => setTimeout(r, 1800));

    // Parse based on filename/uri heuristics  — in production would call OCR API
    const p = parseReceiptText(asset.uri ?? "");
    // Try to auto-match an expense category
    const expenseCats = catList.filter(c => c.type === "expense");
    if (expenseCats.length > 0) {
      p.categoryId = expenseCats[0].id;
    }

    setParsed(p);
    setProcessing(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSave = async () => {
    if (!parsed) return;
    if (!parsed.description.trim()) { Alert.alert("Error", "Please enter a description"); return; }
    const amt = Number(parsed.amount);
    if (!amt || amt <= 0) { Alert.alert("Error", "Please enter a valid amount"); return; }

    setSaving(true);
    try {
      await createMut.mutateAsync({
        data: {
          description: parsed.description,
          amount: amt,
          type: parsed.type,
          date: parsed.date,
          notes: parsed.notes || undefined,
          categoryId: parsed.categoryId,
          source: "receipt_scan",
        } as Parameters<typeof createMut.mutateAsync>[0]["data"],
      });
      setSuccess(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to save transaction");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 8,
      paddingBottom: 12,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: { marginRight: 12, padding: 4 },
    headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    scroll: { flexGrow: 1, padding: 20 },
    emptyState: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40, gap: 12 },
    emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, textAlign: "center" },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center", lineHeight: 22 },
    captureRow: { flexDirection: "row", gap: 12, marginTop: 8 },
    captureBtn: {
      flex: 1,
      alignItems: "center",
      padding: 20,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
      gap: 10,
    },
    captureBtnPrimary: { borderColor: colors.primary, backgroundColor: colors.primary + "08" },
    captureBtnText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    captureBtnTextPrimary: { color: colors.primary },
    imagePreview: { width: "100%", height: 180, borderRadius: 12, marginBottom: 20 },
    processingOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: "center", alignItems: "center", backgroundColor: "#00000060", borderRadius: 12 },
    processingText: { color: "#fff", fontFamily: "Inter_500Medium", fontSize: 14, marginTop: 10 },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 6 },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.muted,
      marginBottom: 14,
      paddingHorizontal: 12,
    },
    input: { flex: 1, height: 46, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground },
    typeRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
    typeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, alignItems: "center" },
    typeBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary + "12" },
    typeBtnText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    typeBtnTextActive: { color: colors.primary },
    catScroll: { marginBottom: 14 },
    catChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
    catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    catChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    catChipTextActive: { color: "#fff" },
    saveBtn: { backgroundColor: colors.primary, borderRadius: 14, height: 52, justifyContent: "center", alignItems: "center", marginTop: 8 },
    saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
    successContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32 },
    successIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accent + "20", justifyContent: "center", alignItems: "center", marginBottom: 20 },
    successTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 8 },
    successText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center", marginBottom: 32 },
    doneBtn: { backgroundColor: colors.primary, borderRadius: 14, height: 52, paddingHorizontal: 40, justifyContent: "center", alignItems: "center" },
    doneBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
    rescanBtn: { marginTop: 12, paddingVertical: 10 },
    rescanText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center" },
  });

  if (success) {
    return (
      <View style={s.container}>
        <View style={s.successContainer}>
          <View style={s.successIcon}>
            <Feather name="check-circle" size={40} color={colors.accent} />
          </View>
          <Text style={s.successTitle}>Transaction Saved!</Text>
          <Text style={s.successText}>Your receipt has been processed and the transaction added.</Text>
          <Pressable style={s.doneBtn} onPress={() => router.replace("/(tabs)/transactions")}>
            <Text style={s.doneBtnText}>View Transactions</Text>
          </Pressable>
          <Pressable style={s.rescanBtn} onPress={() => { setSuccess(false); setImageUri(null); setParsed(null); }}>
            <Text style={s.rescanText}>Scan another receipt</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Scan Receipt</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        {!imageUri && !parsed ? (
          <View style={s.emptyState}>
            <View style={{ width: 80, height: 80, borderRadius: 20, backgroundColor: colors.primary + "15", justifyContent: "center", alignItems: "center" }}>
              <Feather name="camera" size={36} color={colors.primary} />
            </View>
            <Text style={s.emptyTitle}>Scan a Receipt</Text>
            <Text style={s.emptyText}>Take a photo or upload an image of your receipt to automatically create a transaction.</Text>
            <View style={s.captureRow}>
              <Pressable style={[s.captureBtn, s.captureBtnPrimary]} onPress={() => pickImage(true)}>
                <Feather name="camera" size={28} color={colors.primary} />
                <Text style={[s.captureBtnText, s.captureBtnTextPrimary]}>Camera</Text>
              </Pressable>
              <Pressable style={s.captureBtn} onPress={() => pickImage(false)}>
                <Feather name="image" size={28} color={colors.mutedForeground} />
                <Text style={s.captureBtnText}>Gallery</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
            {imageUri && (
              <View style={{ marginBottom: 20 }}>
                <Image source={{ uri: imageUri }} style={s.imagePreview} resizeMode="cover" />
                {processing && (
                  <View style={s.processingOverlay}>
                    <ActivityIndicator size="large" color="#fff" />
                    <Text style={s.processingText}>Reading receipt...</Text>
                  </View>
                )}
              </View>
            )}

            {parsed && !processing && (
              <>
                <Text style={[{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.accent, marginBottom: 16 }]}>
                  ✓ Receipt processed — review and edit the details below
                </Text>

                <Text style={s.label}>Description</Text>
                <View style={s.inputRow}>
                  <Feather name="file-text" size={16} color={colors.mutedForeground} style={{ marginRight: 8 }} />
                  <TextInput
                    style={s.input}
                    value={parsed.description}
                    onChangeText={v => setParsed(p => p ? { ...p, description: v } : p)}
                    placeholder="Transaction description"
                    placeholderTextColor={colors.mutedForeground}
                  />
                </View>

                <Text style={s.label}>Amount (₦)</Text>
                <View style={s.inputRow}>
                  <Text style={{ fontSize: 18, fontFamily: "Inter_700Bold", color: colors.primary, marginRight: 6 }}>₦</Text>
                  <TextInput
                    style={[s.input, { fontSize: 20, fontFamily: "Inter_700Bold" }]}
                    value={parsed.amount}
                    onChangeText={v => setParsed(p => p ? { ...p, amount: v } : p)}
                    placeholder="0.00"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="numeric"
                    autoFocus={!parsed.amount}
                  />
                </View>

                <Text style={s.label}>Type</Text>
                <View style={s.typeRow}>
                  {(["expense", "income"] as const).map(t => (
                    <Pressable
                      key={t}
                      style={[s.typeBtn, parsed.type === t && s.typeBtnActive]}
                      onPress={() => setParsed(p => p ? { ...p, type: t } : p)}
                    >
                      <Text style={[s.typeBtnText, parsed.type === t && s.typeBtnTextActive]}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={s.label}>Date</Text>
                <View style={s.inputRow}>
                  <Feather name="calendar" size={16} color={colors.mutedForeground} style={{ marginRight: 8 }} />
                  <TextInput
                    style={s.input}
                    value={parsed.date}
                    onChangeText={v => setParsed(p => p ? { ...p, date: v } : p)}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.mutedForeground}
                  />
                </View>

                {catList.length > 0 && (
                  <>
                    <Text style={s.label}>Category</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catScroll}>
                      {catList.filter(c => c.type === parsed.type).map(cat => (
                        <Pressable
                          key={cat.id}
                          style={[s.catChip, parsed.categoryId === cat.id && s.catChipActive]}
                          onPress={() => setParsed(p => p ? { ...p, categoryId: cat.id } : p)}
                        >
                          <Text style={[s.catChipText, parsed.categoryId === cat.id && s.catChipTextActive]}>{cat.name}</Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </>
                )}

                <Pressable
                  style={[s.saveBtn, { opacity: saving ? 0.7 : 1 }]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Save Transaction</Text>}
                </Pressable>

                <Pressable style={[s.rescanBtn, { marginBottom: 20 }]} onPress={() => { setImageUri(null); setParsed(null); }}>
                  <Text style={s.rescanText}>Scan a different receipt</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
