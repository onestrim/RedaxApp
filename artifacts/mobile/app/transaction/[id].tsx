import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  useGetTransaction,
  useDeleteTransaction,
  useUpdateTransaction,
  useListCategories,
  getGetTransactionQueryKey,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });
}

export default function TransactionDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === "new";

  const { data: tx, isLoading } = useGetTransaction(Number(id), { query: { enabled: !isNew, queryKey: getGetTransactionQueryKey(Number(id)) } });
  const { data: categories } = useListCategories();
  const deleteMut = useDeleteTransaction();
  const updateMut = useUpdateTransaction();

  const [editDesc, setEditDesc] = useState(false);
  const [desc, setDesc] = useState("");

  const catList = (categories as { id: number; name: string; type: string }[] | undefined) ?? [];
  const txData = tx as { id: number; description: string; amount: string | number; type: string; date: string; categoryName?: string; categoryId?: number; source?: string; notes?: string } | undefined;

  const handleDelete = () => {
    Alert.alert("Delete Transaction", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try {
            await deleteMut.mutateAsync({ id: Number(id) });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            router.back();
          } catch {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          }
        }
      },
    ]);
  };

  const handleSaveDesc = async () => {
    try {
      await updateMut.mutateAsync({ id: Number(id), data: { description: desc } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditDesc(false);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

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
    deleteBtn: { padding: 8 },
    heroCard: {
      margin: 20,
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 28,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeIcon: {
      width: 60,
      height: 60,
      borderRadius: 18,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    amount: { fontSize: 32, fontFamily: "Inter_700Bold", marginBottom: 4 },
    typeBadge: {
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 20,
      marginBottom: 10,
    },
    typeBadgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
    descText: { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center" },
    section: { marginHorizontal: 20, marginBottom: 16 },
    card: { backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    rowLast: { borderBottomWidth: 0 },
    rowLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.mutedForeground, flex: 1 },
    rowValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground },
    pb: { height: 60 },
  });

  if (isNew) {
    router.replace("/(tabs)/transactions");
    return null;
  }

  if (isLoading) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!txData) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Transaction not found</Text>
      </View>
    );
  }

  const isIncome = txData.type === "income";

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Transaction</Text>
        <Pressable style={s.deleteBtn} onPress={handleDelete}>
          <Feather name="trash-2" size={20} color={colors.destructive} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.heroCard}>
          <View style={[s.typeIcon, { backgroundColor: isIncome ? colors.income + "20" : colors.expense + "20" }]}>
            <Feather
              name={isIncome ? "arrow-down-circle" : "arrow-up-circle"}
              size={30}
              color={isIncome ? colors.income : colors.expense}
            />
          </View>
          <Text style={[s.amount, { color: isIncome ? colors.income : colors.expense }]}>
            {isIncome ? "+" : "-"}{fmtAmount(Number(txData.amount))}
          </Text>
          <View style={[s.typeBadge, { backgroundColor: isIncome ? colors.income + "15" : colors.expense + "15" }]}>
            <Text style={[s.typeBadgeText, { color: isIncome ? colors.income : colors.expense }]}>
              {txData.type.toUpperCase()}
            </Text>
          </View>
          {editDesc ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
              <TextInput
                style={{ flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground, borderBottomWidth: 1, borderColor: colors.primary, paddingBottom: 4 }}
                value={desc}
                onChangeText={setDesc}
                autoFocus
              />
              <Pressable onPress={handleSaveDesc}>
                <Feather name="check" size={20} color={colors.accent} />
              </Pressable>
              <Pressable onPress={() => setEditDesc(false)}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => { setDesc(txData.description); setEditDesc(true); }}>
              <Text style={s.descText}>{txData.description}</Text>
            </Pressable>
          )}
        </View>

        <View style={s.section}>
          <View style={s.card}>
            <View style={s.row}>
              <Text style={s.rowLabel}>Date</Text>
              <Text style={s.rowValue}>{new Date(txData.date).toLocaleDateString("en-NG", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>Category</Text>
              <Text style={s.rowValue}>{txData.categoryName ?? "Uncategorized"}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>Source</Text>
              <Text style={s.rowValue}>{txData.source ?? "Manual"}</Text>
            </View>
            {txData.notes && (
              <View style={[s.row, s.rowLast]}>
                <Text style={s.rowLabel}>Notes</Text>
                <Text style={[s.rowValue, { flex: 2, textAlign: "right" }]}>{txData.notes}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={s.pb} />
      </ScrollView>
    </View>
  );
}
