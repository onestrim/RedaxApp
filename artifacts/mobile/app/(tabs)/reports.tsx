import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useListReports, useGenerateReport } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: reports, isLoading, refetch } = useListReports();
  const genMut = useGenerateReport();

  const [showGen, setShowGen] = useState(false);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [generating, setGenerating] = useState(false);

  const reportList = (reports as { id: number; month: string; totalIncome: string | number; totalExpenses: string | number; estimatedTax: string | number; taxBracket?: string; status?: string }[] | undefined) ?? [];

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await genMut.mutateAsync({ data: { period: month } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowGen(false);
      refetch();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to generate report");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setGenerating(false);
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 12,
      paddingBottom: 12,
      paddingHorizontal: 20,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    title: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground },
    genBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 8,
      gap: 6,
    },
    genBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
    card: {
      margin: 20,
      marginBottom: 0,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    cardMonth: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground },
    cardBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      backgroundColor: colors.accent + "20",
    },
    cardBadgeText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.accent },
    cardBody: { padding: 16 },
    rowStat: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
    statLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    statValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    taxBox: {
      backgroundColor: colors.primary + "12",
      borderRadius: 10,
      padding: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 4,
    },
    taxLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.primary },
    taxValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.primary },
    viewBtn: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 6,
    },
    viewBtnText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.primary },
    empty: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 80 },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 12, textAlign: "center" },
    modal: { flex: 1, justifyContent: "flex-end", backgroundColor: "#00000066" },
    sheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: insets.bottom + 24,
    },
    sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 6 },
    sheetSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginBottom: 20 },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.muted,
      paddingHorizontal: 14,
      marginBottom: 20,
    },
    input: { flex: 1, height: 48, fontSize: 16, fontFamily: "Inter_500Medium", color: colors.foreground },
    confirmBtn: { backgroundColor: colors.primary, borderRadius: 12, height: 52, justifyContent: "center", alignItems: "center" },
    confirmText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
    cancelBtn: { alignItems: "center", paddingVertical: 14 },
    cancelText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    pb: { height: 100 },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Tax Reports</Text>
        <Pressable style={s.genBtn} onPress={() => setShowGen(true)}>
          <Feather name="plus" size={16} color="#fff" />
          <Text style={s.genBtnText}>Generate</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={reportList}
          keyExtractor={r => String(r.id)}
          scrollEnabled={!!reportList.length}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="file-text" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No reports yet.{"\n"}Generate your first tax report.</Text>
            </View>
          }
          renderItem={({ item: r }) => (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <Text style={s.cardMonth}>{r.month}</Text>
                <View style={s.cardBadge}>
                  <Text style={s.cardBadgeText}>{r.status ?? "generated"}</Text>
                </View>
              </View>
              <View style={s.cardBody}>
                <View style={s.rowStat}>
                  <Text style={s.statLabel}>Total Income</Text>
                  <Text style={[s.statValue, { color: colors.income }]}>{fmtAmount(Number(r.totalIncome))}</Text>
                </View>
                <View style={s.rowStat}>
                  <Text style={s.statLabel}>Total Expenses</Text>
                  <Text style={[s.statValue, { color: colors.expense }]}>{fmtAmount(Number(r.totalExpenses))}</Text>
                </View>
                {r.taxBracket && (
                  <View style={s.rowStat}>
                    <Text style={s.statLabel}>Tax Bracket</Text>
                    <Text style={s.statValue}>{r.taxBracket}</Text>
                  </View>
                )}
                <View style={s.taxBox}>
                  <Text style={s.taxLabel}>Estimated Tax (FIRS)</Text>
                  <Text style={s.taxValue}>{fmtAmount(Number(r.estimatedTax))}</Text>
                </View>
              </View>
              <Pressable style={s.viewBtn} onPress={() => router.push(`/report/${r.id}`)}>
                <Text style={s.viewBtnText}>View Full Report</Text>
                <Feather name="arrow-right" size={14} color={colors.primary} />
              </Pressable>
            </View>
          )}
          ListFooterComponent={<View style={s.pb} />}
          refreshing={false}
          onRefresh={refetch}
        />
      )}

      <Modal visible={showGen} transparent animationType="slide" onRequestClose={() => setShowGen(false)}>
        <Pressable style={s.modal} onPress={() => setShowGen(false)}>
          <Pressable style={s.sheet} onPress={e => e.stopPropagation()}>
            <Text style={s.sheetTitle}>Generate Tax Report</Text>
            <Text style={s.sheetSub}>Enter the month to compute your FIRS tax estimate</Text>
            <View style={s.inputRow}>
              <Feather name="calendar" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
              <TextInput
                style={s.input}
                placeholder="YYYY-MM"
                placeholderTextColor={colors.mutedForeground}
                value={month}
                onChangeText={setMonth}
                autoCapitalize="none"
              />
            </View>
            <Pressable style={[s.confirmBtn, { opacity: generating ? 0.7 : 1 }]} onPress={handleGenerate} disabled={generating}>
              {generating ? <ActivityIndicator color="#fff" /> : <Text style={s.confirmText}>Generate Report</Text>}
            </Pressable>
            <Pressable style={s.cancelBtn} onPress={() => setShowGen(false)}>
              <Text style={s.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
