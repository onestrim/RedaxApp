import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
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
  useGetWallet,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function SummaryCard({ label, amount, color, icon, isCount }: { label: string; amount: number; color: string; icon: string; isCount?: boolean }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: colors.radius, padding: 14, borderWidth: 1, borderColor: colors.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
        <View style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: color + "20", justifyContent: "center", alignItems: "center", marginRight: 6 }}>
          <Feather name={icon as never} size={14} color={color} />
        </View>
        <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: colors.mutedForeground, flex: 1 }} numberOfLines={1}>{label}</Text>
      </View>
      <Text style={{ fontSize: 16, fontFamily: "Inter_700Bold", color: color }}>
        {isCount ? String(amount) : fmtAmount(amount)}
      </Text>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const [copied, setCopied] = useState<"username" | "account" | null>(null);

  const { data: wallet, refetch: refetchWallet } = useGetWallet();
  const { data: summary, isLoading: sLoading, refetch: refetchSummary } = useGetDashboardSummary();
  const { data: monthly } = useGetMonthlyBreakdown();
  const { data: recent, isLoading: rLoading, refetch: refetchRecent } = useGetRecentTransactions();

  const walletBalance = Number((wallet as { balance?: string | number } | undefined)?.balance ?? 0);

  const handleCopy = async (type: "username" | "account", text: string) => {
    await Clipboard.setStringAsync(text);
    setCopied(type);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setCopied(null), 2000);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 12,
      paddingBottom: 0,
      backgroundColor: colors.primary,
    },
    headerTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      paddingHorizontal: 20,
      marginBottom: 20,
    },
    greeting: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#ffffff99" },
    name: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#ffffff", marginTop: 2 },
    balanceLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#ffffff80", marginBottom: 4 },
    balanceAmt: { fontSize: 30, fontFamily: "Inter_700Bold", color: "#ffffff", marginBottom: 16 },
    accountInfoRow: {
      flexDirection: "row",
      paddingHorizontal: 20,
      paddingBottom: 20,
      gap: 10,
    },
    accountChip: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#ffffff15",
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 8,
    },
    accountChipLabel: { fontSize: 10, fontFamily: "Inter_400Regular", color: "#ffffff80", marginBottom: 1 },
    accountChipValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#ffffff" },
    copiedBadge: { fontSize: 10, fontFamily: "Inter_400Regular", color: colors.accent },
    actionRow: {
      flexDirection: "row",
      backgroundColor: colors.card,
      paddingHorizontal: 20,
      paddingVertical: 14,
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    actionBtn: {
      flex: 1,
      alignItems: "center",
      gap: 6,
    },
    actionIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.primary + "15",
      justifyContent: "center",
      alignItems: "center",
    },
    actionLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.foreground },
    scroll: { flex: 1 },
    section: { paddingHorizontal: 20, paddingTop: 18 },
    sectionTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 },
    row: { flexDirection: "row", gap: 10, marginBottom: 10 },
    card: { backgroundColor: colors.card, borderRadius: colors.radius, padding: 16, borderWidth: 1, borderColor: colors.border },
    txRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    txIcon: { width: 36, height: 36, borderRadius: 9, justifyContent: "center", alignItems: "center", marginRight: 10 },
    txDesc: { flex: 1 },
    txTitle: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground },
    txSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 1 },
    txAmount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
    seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10 },
    seeAllText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.primary, marginRight: 4 },
    pb: { height: 100 },
  });

  const firstName = user?.name?.split(" ")[0] ?? "there";
  const income = Number(summary?.totalIncome ?? 0);
  const expenses = Number(summary?.totalExpenses ?? 0);
  const taxEst = Number(summary?.estimatedTax ?? 0);
  const txCount = Number(summary?.transactionCount ?? 0);

  const quickActions = [
    { icon: "send", label: "Send", onPress: () => router.push("/send-money") },
    { icon: "camera", label: "Scan Receipt", onPress: () => router.push("/scan-receipt") },
    { icon: "arrow-down-circle", label: "Fund", onPress: () => router.push("/(tabs)/wallet") },
    { icon: "file-text", label: "Reports", onPress: () => router.push("/(tabs)/reports") },
  ];

  if (sLoading) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Green Header with Balance + Account Info */}
      <View style={s.header}>
        <View style={s.headerTop}>
          <View>
            <Text style={s.greeting}>Good day,</Text>
            <Text style={s.name}>{firstName} 👋</Text>
          </View>
          <Pressable onPress={() => router.push("/(tabs)/settings")} style={{ padding: 4 }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: "#ffffff20", justifyContent: "center", alignItems: "center" }}>
              <Feather name="user" size={20} color="#ffffff" />
            </View>
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
          <Text style={s.balanceLabel}>Wallet Balance</Text>
          <Text style={s.balanceAmt}>{fmtAmount(walletBalance)}</Text>
        </View>

        <View style={s.accountInfoRow}>
          <Pressable
            style={s.accountChip}
            onPress={() => user?.username && handleCopy("username", user.username)}
          >
            <Feather name="at-sign" size={14} color="#ffffff80" />
            <View style={{ flex: 1 }}>
              <Text style={s.accountChipLabel}>Username</Text>
              <Text style={s.accountChipValue} numberOfLines={1}>@{user?.username ?? "—"}</Text>
            </View>
            {copied === "username" ? (
              <Text style={s.copiedBadge}>Copied!</Text>
            ) : (
              <Feather name="copy" size={12} color="#ffffff60" />
            )}
          </Pressable>

          <Pressable
            style={s.accountChip}
            onPress={() => user?.accountNumber && handleCopy("account", user.accountNumber)}
          >
            <Feather name="credit-card" size={14} color="#ffffff80" />
            <View style={{ flex: 1 }}>
              <Text style={s.accountChipLabel}>Account No.</Text>
              <Text style={s.accountChipValue} numberOfLines={1}>{user?.accountNumber ?? "—"}</Text>
            </View>
            {copied === "account" ? (
              <Text style={s.copiedBadge}>Copied!</Text>
            ) : (
              <Feather name="copy" size={12} color="#ffffff60" />
            )}
          </Pressable>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={s.actionRow}>
        {quickActions.map(a => (
          <Pressable key={a.label} style={({ pressed }) => [s.actionBtn, { opacity: pressed ? 0.7 : 1 }]} onPress={a.onPress}>
            <View style={s.actionIcon}>
              <Feather name={a.icon as never} size={20} color={colors.primary} />
            </View>
            <Text style={s.actionLabel}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => { refetchSummary(); refetchRecent(); refetchWallet(); }} tintColor={colors.primary} />
        }
      >
        {/* Tax estimate */}
        {taxEst > 0 && (
          <View style={s.section}>
            <View style={[s.card, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.primary }}>Estimated Tax (FIRS)</Text>
                  <Text style={{ fontSize: 22, fontFamily: "Inter_700Bold", color: colors.primary, marginTop: 4 }}>{fmtAmount(taxEst)}</Text>
                </View>
                <Feather name="alert-circle" size={28} color={colors.primary} />
              </View>
            </View>
          </View>
        )}

        {/* Stats */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>This Month</Text>
          <View style={s.row}>
            <SummaryCard label="Income" amount={income} color={colors.income} icon="arrow-down-circle" />
            <SummaryCard label="Expenses" amount={expenses} color={colors.expense} icon="arrow-up-circle" />
          </View>
          <View style={s.row}>
            <SummaryCard label="Net Balance" amount={income - expenses} color={income >= expenses ? colors.accent : colors.expense} icon="activity" />
            <SummaryCard label="Transactions" amount={txCount} color={colors.primary} icon="list" isCount />
          </View>
        </View>

        {/* Recent transactions */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Recent Activity</Text>
          <View style={s.card}>
            {(!recent || (recent as unknown[]).length === 0) ? (
              <View style={{ paddingVertical: 20, alignItems: "center" }}>
                <Feather name="inbox" size={28} color={colors.mutedForeground} />
                <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 6 }}>No recent transactions</Text>
              </View>
            ) : (
              <>
                {(recent as { id: number; description: string; amount: string | number; type: string; date: string; categoryName?: string }[]).slice(0, 5).map(tx => (
                  <Pressable key={tx.id} style={s.txRow} onPress={() => router.push(`/transaction/${tx.id}`)}>
                    <View style={[s.txIcon, { backgroundColor: tx.type === "income" ? colors.income + "20" : colors.expense + "20" }]}>
                      <Feather name={tx.type === "income" ? "arrow-down" : "arrow-up"} size={16} color={tx.type === "income" ? colors.income : colors.expense} />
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
                  <Text style={s.seeAllText}>See all</Text>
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
