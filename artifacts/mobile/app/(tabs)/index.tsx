import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  useGetDashboardSummary,
  useGetMonthlyBreakdown,
  useGetRecentTransactions,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function SummaryCard({ label, amount, color, icon }: { label: string; amount: number; color: string; icon: string }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: colors.radius, padding: 16, borderWidth: 1, borderColor: colors.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: color + "20", justifyContent: "center", alignItems: "center", marginRight: 8 }}>
          <Feather name={icon as never} size={16} color={color} />
        </View>
        <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground }}>{label}</Text>
      </View>
      <Text style={{ fontSize: 18, fontFamily: "Inter_700Bold", color: color }}>{fmtAmount(amount)}</Text>
    </View>
  );
}

function MiniBar({ data }: { data: { month: string; income: string | number; expenses: string | number }[] }) {
  const colors = useColors();
  if (!data || data.length === 0) return null;
  const last6 = data.slice(-6);
  const max = Math.max(...last6.map(d => Math.max(Number(d.income), Number(d.expenses))), 1);
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 60 }}>
      {last6.map((d, i) => {
        const incPct = (Number(d.income) / max) * 100;
        const expPct = (Number(d.expenses) / max) * 100;
        return (
          <View key={i} style={{ flex: 1, alignItems: "center", gap: 2, flexDirection: "row", justifyContent: "center", gap: 1 }}>
            <View style={{ width: 8, height: `${incPct}%` as unknown as number, backgroundColor: colors.income, borderRadius: 3, minHeight: 2 }} />
            <View style={{ width: 8, height: `${expPct}%` as unknown as number, backgroundColor: colors.expense, borderRadius: 3, minHeight: 2 }} />
          </View>
        );
      })}
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: summary, isLoading: sLoading, refetch: refetchSummary } = useGetDashboardSummary();
  const { data: monthly, isLoading: mLoading } = useGetMonthlyBreakdown();
  const { data: recent, isLoading: rLoading, refetch: refetchRecent } = useGetRecentTransactions();

  const isLoading = sLoading || mLoading || rLoading;

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 16,
      paddingBottom: 16,
      paddingHorizontal: 20,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    greeting: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    name: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 2 },
    scroll: { flex: 1 },
    section: { paddingHorizontal: 20, paddingTop: 20 },
    sectionTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 },
    row: { flexDirection: "row", gap: 12, marginBottom: 12 },
    card: { backgroundColor: colors.card, borderRadius: colors.radius, padding: 16, borderWidth: 1, borderColor: colors.border },
    taxCard: { backgroundColor: colors.primary, borderRadius: colors.radius, padding: 20, marginBottom: 12 },
    taxLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#ffffff99", marginBottom: 4 },
    taxAmount: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#ffffff" },
    taxSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#ffffff80", marginTop: 6 },
    txRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    txIcon: {
      width: 38,
      height: 38,
      borderRadius: 10,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    txDesc: { flex: 1 },
    txTitle: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground },
    txSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    txAmount: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
    seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 12 },
    seeAllText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.primary, marginRight: 4 },
    pb: { height: 100 },
  });

  if (isLoading) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const firstName = user?.fullName?.split(" ")[0] ?? "there";
  const income = Number(summary?.totalIncome ?? 0);
  const expenses = Number(summary?.totalExpenses ?? 0);
  const net = Number(summary?.netBalance ?? 0);
  const taxEst = Number(summary?.estimatedTax ?? 0);

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.greeting}>Good day,</Text>
        <Text style={s.name}>{firstName} 👋</Text>
      </View>

      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => { refetchSummary(); refetchRecent(); }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Tax liability card */}
        <View style={s.section}>
          <View style={s.taxCard}>
            <Text style={s.taxLabel}>Estimated Tax Liability</Text>
            <Text style={s.taxAmount}>{fmtAmount(taxEst)}</Text>
            <Text style={s.taxSub}>Based on {summary?.month ?? "this month"} income</Text>
          </View>
        </View>

        {/* Summary cards */}
        <View style={[s.section, { paddingTop: 0 }]}>
          <View style={s.row}>
            <SummaryCard label="Income" amount={income} color={colors.income} icon="arrow-down-circle" />
            <SummaryCard label="Expenses" amount={expenses} color={colors.expense} icon="arrow-up-circle" />
          </View>
          <View style={s.row}>
            <SummaryCard label="Net Balance" amount={net} color={net >= 0 ? colors.accent : colors.expense} icon="activity" />
            <SummaryCard label="Transactions" amount={Number(summary?.transactionCount ?? 0)} color={colors.primary} icon="list" />
          </View>
        </View>

        {/* Mini chart */}
        {monthly && monthly.length > 0 && (
          <View style={s.section}>
            <View style={s.card}>
              <Text style={[s.sectionTitle, { marginBottom: 16 }]}>6-Month Trend</Text>
              <MiniBar data={monthly as { month: string; income: string | number; expenses: string | number }[]} />
              <View style={{ flexDirection: "row", gap: 16, marginTop: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.income }} />
                  <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>Income</Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.expense }} />
                  <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>Expenses</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Recent transactions */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Recent Activity</Text>
          <View style={s.card}>
            {(!recent || recent.length === 0) ? (
              <View style={{ paddingVertical: 20, alignItems: "center" }}>
                <Feather name="inbox" size={32} color={colors.mutedForeground} />
                <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 8 }}>No recent transactions</Text>
              </View>
            ) : (
              <>
                {(recent as { id: number; description: string; amount: string | number; type: string; date: string; categoryName?: string }[]).slice(0, 5).map((tx) => (
                  <Pressable key={tx.id} style={s.txRow} onPress={() => router.push(`/transaction/${tx.id}`)}>
                    <View style={[s.txIcon, { backgroundColor: tx.type === "income" ? colors.income + "20" : colors.expense + "20" }]}>
                      <Feather
                        name={tx.type === "income" ? "arrow-down" : "arrow-up"}
                        size={18}
                        color={tx.type === "income" ? colors.income : colors.expense}
                      />
                    </View>
                    <View style={s.txDesc}>
                      <Text style={s.txTitle} numberOfLines={1}>{tx.description}</Text>
                      <Text style={s.txSub}>{tx.categoryName ?? "Uncategorized"} · {new Date(tx.date).toLocaleDateString("en-NG", { month: "short", day: "numeric" })}</Text>
                    </View>
                    <Text style={[s.txAmount, { color: tx.type === "income" ? colors.income : colors.expense }]}>
                      {tx.type === "income" ? "+" : "-"}{fmtAmount(Number(tx.amount))}
                    </Text>
                  </Pressable>
                ))}
                <Pressable style={s.seeAll} onPress={() => router.push("/(tabs)/transactions")}>
                  <Text style={s.seeAllText}>See all transactions</Text>
                  <Feather name="arrow-right" size={14} color={colors.primary} />
                </Pressable>
              </>
            )}
          </View>
        </View>

        <View style={s.pb} />
      </ScrollView>
    </View>
  );
}
