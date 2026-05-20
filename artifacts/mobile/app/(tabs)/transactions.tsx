import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  useListTransactions,
  useDeleteTransaction,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

type FilterType = "all" | "income" | "expense";

export default function TransactionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const { data, isLoading, refetch } = useListTransactions({
    type: filter === "all" ? undefined : filter,
    search: search || undefined,
    limit: 50,
  } as Parameters<typeof useListTransactions>[0]);

  const deleteMut = useDeleteTransaction();

  const transactions = (data as { transactions?: { id: number; description: string; amount: string | number; type: string; date: string; categoryName?: string; source?: string }[]; total?: number } | undefined)?.transactions ?? [];

  const handleDelete = async (id: number) => {
    try {
      await deleteMut.mutateAsync({ id });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refetch();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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
    },
    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    title: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground },
    addBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 10,
      paddingHorizontal: 12,
      marginBottom: 10,
    },
    searchInput: {
      flex: 1,
      height: 40,
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      marginLeft: 8,
    },
    filterRow: { flexDirection: "row", gap: 8 },
    filterBtn: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    filterText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    filterTextActive: { color: "#fff" },
    txRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    txIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    txDesc: { flex: 1 },
    txTitle: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.foreground },
    txSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    txRight: { alignItems: "flex-end" },
    txAmount: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
    txDate: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    empty: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 80 },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 12 },
    pb: { height: 100 },
  });

  const renderItem = ({ item: tx }: { item: typeof transactions[0] }) => (
    <Pressable
      style={({ pressed }) => [s.txRow, { opacity: pressed ? 0.7 : 1 }]}
      onPress={() => router.push(`/transaction/${tx.id}`)}
      onLongPress={() => handleDelete(tx.id)}
    >
      <View style={[s.txIcon, { backgroundColor: tx.type === "income" ? colors.income + "20" : colors.expense + "20" }]}>
        <Feather
          name={tx.type === "income" ? "arrow-down-circle" : "arrow-up-circle"}
          size={20}
          color={tx.type === "income" ? colors.income : colors.expense}
        />
      </View>
      <View style={s.txDesc}>
        <Text style={s.txTitle} numberOfLines={1}>{tx.description}</Text>
        <Text style={s.txSub}>{tx.categoryName ?? "Uncategorized"}{tx.source ? ` · ${tx.source}` : ""}</Text>
      </View>
      <View style={s.txRight}>
        <Text style={[s.txAmount, { color: tx.type === "income" ? colors.income : colors.expense }]}>
          {tx.type === "income" ? "+" : "-"}{fmtAmount(Number(tx.amount))}
        </Text>
        <Text style={s.txDate}>{new Date(tx.date).toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" })}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <Text style={s.title}>Transactions</Text>
          <Pressable style={s.addBtn} onPress={() => router.push("/transaction/new")}>
            <Feather name="plus" size={20} color="#fff" />
          </Pressable>
        </View>
        <View style={s.searchRow}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            placeholder="Search transactions..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {!!search && (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
        <View style={s.filterRow}>
          {(["all", "income", "expense"] as FilterType[]).map(f => (
            <Pressable
              key={f}
              style={[s.filterBtn, filter === f && s.filterBtnActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[s.filterText, filter === f && s.filterTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={tx => String(tx.id)}
          renderItem={renderItem}
          scrollEnabled={!!transactions.length}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="inbox" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No transactions found</Text>
            </View>
          }
          ListFooterComponent={<View style={s.pb} />}
          refreshing={false}
          onRefresh={refetch}
        />
      )}
    </View>
  );
}
