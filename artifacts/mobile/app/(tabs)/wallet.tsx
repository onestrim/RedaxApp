import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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

import {
  useGetWallet,
  useGetWalletHistory,
  useFundWallet,
  useWithdrawFromWallet,
} from "@workspace/api-client-react";
import { router } from "expo-router";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

type Gateway = "paystack" | "flutterwave";

export default function WalletScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: wallet, isLoading: wLoading, refetch } = useGetWallet();
  const { data: history, isLoading: hLoading, refetch: refetchHistory } = useGetWalletHistory();

  const fundMut = useFundWallet();
  const withdrawMut = useWithdrawFromWallet();

  const [showFund, setShowFund] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState("");
  const [gateway, setGateway] = useState<Gateway>("paystack");
  const [loading, setLoading] = useState(false);

  const handleFund = async () => {
    const amt = Number(amount);
    if (!amt || amt < 100) { Alert.alert("Invalid amount", "Minimum funding is ₦100"); return; }
    setLoading(true);
    try {
      const res = await fundMut.mutateAsync({ data: { amount: amt, gateway } });
      setShowFund(false);
      setAmount("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if ((res as { paymentUrl?: string }).paymentUrl) {
        Alert.alert("Payment Link", `Open: ${(res as { paymentUrl?: string }).paymentUrl}`);
      }
      refetch(); refetchHistory();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to initiate payment");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amt = Number(amount);
    if (!amt || amt < 100) { Alert.alert("Invalid amount", "Minimum withdrawal is ₦100"); return; }
    setLoading(true);
    try {
      await withdrawMut.mutateAsync({ data: { amount: amt } });
      setShowWithdraw(false);
      setAmount("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Withdrawal Initiated", "Your withdrawal is being processed.");
      refetch(); refetchHistory();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Withdrawal failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const walletData = wallet as { balance?: string | number; currency?: string } | undefined;
  const historyData = (history as { id: number; type: string; amount: string | number; description?: string; createdAt: string; reference?: string }[] | undefined) ?? [];

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 12,
      paddingBottom: 20,
      paddingHorizontal: 20,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    title: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 16 },
    balanceCard: {
      backgroundColor: colors.primary,
      borderRadius: 16,
      padding: 24,
      marginBottom: 0,
    },
    balanceLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#ffffff99", marginBottom: 4 },
    balanceAmt: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#ffffff", marginBottom: 16 },
    actionRow: { flexDirection: "row", gap: 8 },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#ffffff22",
      borderRadius: 12,
      paddingVertical: 12,
      gap: 6,
    },
    actionBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#ffffff" },
    histTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground, paddingHorizontal: 20, paddingVertical: 16 },
    txRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.card,
    },
    txIcon: { width: 38, height: 38, borderRadius: 10, justifyContent: "center", alignItems: "center", marginRight: 12 },
    txDesc: { flex: 1 },
    txType: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground, textTransform: "capitalize" },
    txDate: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    txAmount: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
    modal: { flex: 1, justifyContent: "flex-end", backgroundColor: "#00000066" },
    sheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: insets.bottom + 24,
    },
    sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 20 },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.muted,
      paddingHorizontal: 14,
      marginBottom: 16,
    },
    inputPrefix: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginRight: 6 },
    input: { flex: 1, height: 52, fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground },
    gwRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
    gwBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: "center" },
    gwBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary + "10" },
    gwText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    gwTextActive: { color: colors.primary },
    confirmBtn: { backgroundColor: colors.primary, borderRadius: 12, height: 52, justifyContent: "center", alignItems: "center" },
    confirmText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
    cancelBtn: { alignItems: "center", paddingVertical: 14 },
    cancelText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    empty: { paddingVertical: 40, alignItems: "center" },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 10 },
    pb: { height: 100 },
  });

  if (wLoading) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Wallet</Text>
        <View style={s.balanceCard}>
          <Text style={s.balanceLabel}>Available Balance</Text>
          <Text style={s.balanceAmt}>{fmtAmount(Number(walletData?.balance ?? 0))}</Text>
          <View style={s.actionRow}>
            <Pressable style={s.actionBtn} onPress={() => router.push("/send-money")}>
              <Feather name="send" size={16} color="#ffffff" />
              <Text style={s.actionBtnText}>Send</Text>
            </Pressable>
            <Pressable style={s.actionBtn} onPress={() => { setAmount(""); setShowFund(true); }}>
              <Feather name="arrow-down-circle" size={18} color="#fff" />
              <Text style={s.actionBtnText}>Fund</Text>
            </Pressable>
            <Pressable style={s.actionBtn} onPress={() => { setAmount(""); setShowWithdraw(true); }}>
              <Feather name="arrow-up-circle" size={18} color="#fff" />
              <Text style={s.actionBtnText}>Withdraw</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <FlatList
        data={historyData}
        keyExtractor={item => String(item.id)}
        scrollEnabled={!!historyData.length}
        ListHeaderComponent={<Text style={s.histTitle}>Transaction History</Text>}
        ListEmptyComponent={
          hLoading ? (
            <View style={{ paddingVertical: 30, alignItems: "center" }}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            <View style={s.empty}>
              <Feather name="inbox" size={36} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No wallet transactions yet</Text>
            </View>
          )
        }
        renderItem={({ item: tx }) => {
          const isCredit = tx.type === "credit" || tx.type === "fund";
          return (
            <View style={s.txRow}>
              <View style={[s.txIcon, { backgroundColor: isCredit ? colors.income + "20" : colors.expense + "20" }]}>
                <Feather
                  name={isCredit ? "arrow-down" : "arrow-up"}
                  size={18}
                  color={isCredit ? colors.income : colors.expense}
                />
              </View>
              <View style={s.txDesc}>
                <Text style={s.txType}>{tx.type}</Text>
                <Text style={s.txDate}>{new Date(tx.createdAt).toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" })}</Text>
              </View>
              <Text style={[s.txAmount, { color: isCredit ? colors.income : colors.expense }]}>
                {isCredit ? "+" : "-"}{fmtAmount(Number(tx.amount))}
              </Text>
            </View>
          );
        }}
        ListFooterComponent={<View style={s.pb} />}
        refreshing={false}
        onRefresh={() => { refetch(); refetchHistory(); }}
      />

      {/* Fund Modal */}
      <Modal visible={showFund} transparent animationType="slide" onRequestClose={() => setShowFund(false)}>
        <Pressable style={s.modal} onPress={() => setShowFund(false)}>
          <Pressable style={s.sheet} onPress={e => e.stopPropagation()}>
            <Text style={s.sheetTitle}>Fund Wallet</Text>
            <View style={s.inputRow}>
              <Text style={s.inputPrefix}>₦</Text>
              <TextInput
                style={s.input}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                autoFocus
              />
            </View>
            <View style={s.gwRow}>
              {(["paystack", "flutterwave"] as Gateway[]).map(g => (
                <Pressable key={g} style={[s.gwBtn, gateway === g && s.gwBtnActive]} onPress={() => setGateway(g)}>
                  <Text style={[s.gwText, gateway === g && s.gwTextActive]}>{g.charAt(0).toUpperCase() + g.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={[s.confirmBtn, { opacity: loading ? 0.7 : 1 }]} onPress={handleFund} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.confirmText}>Proceed to Pay</Text>}
            </Pressable>
            <Pressable style={s.cancelBtn} onPress={() => setShowFund(false)}>
              <Text style={s.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Withdraw Modal */}
      <Modal visible={showWithdraw} transparent animationType="slide" onRequestClose={() => setShowWithdraw(false)}>
        <Pressable style={s.modal} onPress={() => setShowWithdraw(false)}>
          <Pressable style={s.sheet} onPress={e => e.stopPropagation()}>
            <Text style={s.sheetTitle}>Withdraw Funds</Text>
            <View style={s.inputRow}>
              <Text style={s.inputPrefix}>₦</Text>
              <TextInput
                style={s.input}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                autoFocus
              />
            </View>
            <Pressable style={[s.confirmBtn, { opacity: loading ? 0.7 : 1 }]} onPress={handleWithdraw} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.confirmText}>Withdraw</Text>}
            </Pressable>
            <Pressable style={s.cancelBtn} onPress={() => setShowWithdraw(false)}>
              <Text style={s.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
