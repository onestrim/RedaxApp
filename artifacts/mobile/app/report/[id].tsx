import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useGetReport } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });
}

export default function ReportDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: report, isLoading } = useGetReport(Number(id));

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: Platform.OS === "web" ? 67 : insets.top + 8,
      paddingBottom: 12,
      paddingHorizontal: 16,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: { marginRight: 12, padding: 4 },
    headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    heroCard: {
      margin: 20,
      backgroundColor: colors.primary,
      borderRadius: 20,
      padding: 24,
    },
    heroLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#ffffff99", marginBottom: 4 },
    heroMonth: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#ffffff", marginBottom: 4 },
    heroSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#ffffff80" },
    section: { marginHorizontal: 20, marginBottom: 16 },
    sectionTitle: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 8,
      marginLeft: 4,
    },
    card: { backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    rowLast: { borderBottomWidth: 0 },
    rowLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    rowValue: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    taxHighlight: {
      backgroundColor: colors.primary + "12",
      borderRadius: 14,
      padding: 20,
      alignItems: "center",
      margin: 20,
      marginTop: 0,
    },
    taxLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.primary, marginBottom: 6 },
    taxAmount: { fontSize: 36, fontFamily: "Inter_700Bold", color: colors.primary },
    taxSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 6, textAlign: "center" },
    pb: { height: 60 },
  });

  if (isLoading) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const r = report as { id: number; month: string; totalIncome: string | number; totalExpenses: string | number; netIncome?: string | number; estimatedTax: string | number; taxBracket?: string; status?: string; transactionCount?: number; effectiveRate?: string | number } | undefined;

  if (!r) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Report not found</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Tax Report</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.heroCard}>
          <Text style={s.heroLabel}>Monthly Report</Text>
          <Text style={s.heroMonth}>{r.month}</Text>
          <Text style={s.heroSub}>{r.status ?? "Generated"} · {r.transactionCount ?? 0} transactions</Text>
        </View>

        <View style={s.taxHighlight}>
          <Text style={s.taxLabel}>Estimated Tax Payable (FIRS)</Text>
          <Text style={s.taxAmount}>{fmtAmount(Number(r.estimatedTax))}</Text>
          {r.taxBracket && (
            <Text style={s.taxSub}>Tax bracket: {r.taxBracket}</Text>
          )}
          {r.effectiveRate !== undefined && (
            <Text style={s.taxSub}>Effective rate: {Number(r.effectiveRate).toFixed(1)}%</Text>
          )}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Income & Expenses</Text>
          <View style={s.card}>
            <View style={s.row}>
              <Text style={s.rowLabel}>Total Income</Text>
              <Text style={[s.rowValue, { color: colors.income }]}>{fmtAmount(Number(r.totalIncome))}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>Total Expenses</Text>
              <Text style={[s.rowValue, { color: colors.expense }]}>{fmtAmount(Number(r.totalExpenses))}</Text>
            </View>
            <View style={[s.row, s.rowLast]}>
              <Text style={s.rowLabel}>Net Income (Taxable)</Text>
              <Text style={s.rowValue}>{fmtAmount(Number(r.netIncome ?? (Number(r.totalIncome) - Number(r.totalExpenses))))}</Text>
            </View>
          </View>
        </View>

        <View style={s.pb} />
      </ScrollView>
    </View>
  );
}
