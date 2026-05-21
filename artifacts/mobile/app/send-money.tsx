import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

import { useLookupWalletUser, useTransferFunds } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

function fmtAmount(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });
}

type Step = "input" | "confirm" | "success";

export default function SendMoneyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [identifier, setIdentifier] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>("input");
  const [resolvedUser, setResolvedUser] = useState<{ id: number; name: string; username?: string | null; accountNumber?: string | null } | null>(null);
  const [txRef, setTxRef] = useState("");
  const [looking, setLooking] = useState(false);

  const lookupMut = useLookupWalletUser({} as Parameters<typeof useLookupWalletUser>[0]);
  const transferMut = useTransferFunds();

  const handleLookup = async () => {
    if (!identifier.trim()) { Alert.alert("Error", "Enter a username or account number"); return; }
    setLooking(true);
    try {
      const params = { identifier: identifier.trim() } as Parameters<typeof lookupMut.refetch>[0] extends { queryParams?: infer P } ? P : never;
      // Use direct fetch via the generated hook's refetch mechanism
      const res = await fetch(`https://${process.env.EXPO_PUBLIC_DOMAIN}/api/wallet/lookup?identifier=${encodeURIComponent(identifier.trim())}`, {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "User not found");
      }
      const data = await res.json();
      setResolvedUser(data);
    } catch (e) {
      Alert.alert("Not Found", e instanceof Error ? e.message : "User not found");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLooking(false);
    }
  };

  const handleNext = () => {
    if (!resolvedUser) { Alert.alert("Error", "First look up a recipient"); return; }
    const amt = Number(amount);
    if (!amt || amt < 1) { Alert.alert("Error", "Enter a valid amount"); return; }
    setStep("confirm");
  };

  const handleTransfer = async () => {
    const amt = Number(amount);
    try {
      const res = await transferMut.mutateAsync({
        data: { identifier: identifier.trim(), amount: amt, description: note || undefined },
      });
      setTxRef((res as { reference?: string }).reference ?? "");
      setStep("success");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Transfer Failed", e instanceof Error ? e.message : "Could not complete transfer");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 6 },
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
    input: { flex: 1, height: 50, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground },
    lookupBtn: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    lookupBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
    recipientCard: {
      backgroundColor: colors.secondary,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      borderWidth: 1,
      borderColor: colors.primary + "30",
    },
    recipientAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    recipientAvatarText: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#fff" },
    recipientName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    recipientSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    amountRow: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1.5,
      borderColor: colors.primary,
      borderRadius: 16,
      backgroundColor: colors.card,
      paddingHorizontal: 16,
      marginBottom: 16,
    },
    amountPrefix: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.primary, marginRight: 4 },
    amountInput: { flex: 1, height: 64, fontSize: 32, fontFamily: "Inter_700Bold", color: colors.foreground },
    nextBtn: { backgroundColor: colors.primary, borderRadius: 14, height: 54, justifyContent: "center", alignItems: "center", marginTop: 8 },
    nextBtnText: { color: "#fff", fontSize: 17, fontFamily: "Inter_600SemiBold" },
    confirmCard: { backgroundColor: colors.card, borderRadius: 16, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: colors.border },
    confirmRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    confirmRowLast: { borderBottomWidth: 0 },
    confirmLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    confirmValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    confirmAmount: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.primary, textAlign: "center", marginVertical: 20 },
    successContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32 },
    successIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accent + "20", justifyContent: "center", alignItems: "center", marginBottom: 20 },
    successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 8 },
    successSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center", lineHeight: 20, marginBottom: 8 },
    successRef: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginBottom: 32 },
    doneBtn: { backgroundColor: colors.primary, borderRadius: 14, height: 52, paddingHorizontal: 40, justifyContent: "center", alignItems: "center" },
    doneBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  });

  if (step === "success") {
    return (
      <View style={s.container}>
        <View style={s.successContainer}>
          <View style={s.successIcon}>
            <Feather name="check-circle" size={40} color={colors.accent} />
          </View>
          <Text style={s.successTitle}>Transfer Sent!</Text>
          <Text style={s.successSub}>
            {fmtAmount(Number(amount))} has been sent to {resolvedUser?.name}
          </Text>
          <Text style={s.successRef}>Ref: {txRef}</Text>
          <Pressable style={s.doneBtn} onPress={() => router.replace("/" as never)}>
            <Text style={s.doneBtnText}>Back to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (step === "confirm") {
    return (
      <View style={s.container}>
        <View style={s.header}>
          <Pressable style={s.backBtn} onPress={() => setStep("input")}>
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={s.headerTitle}>Confirm Transfer</Text>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.scroll}>
            <Text style={s.confirmAmount}>{fmtAmount(Number(amount))}</Text>

            <View style={s.confirmCard}>
              <View style={s.confirmRow}>
                <Text style={s.confirmLabel}>Recipient</Text>
                <Text style={s.confirmValue}>{resolvedUser?.name}</Text>
              </View>
              <View style={s.confirmRow}>
                <Text style={s.confirmLabel}>Username</Text>
                <Text style={s.confirmValue}>@{resolvedUser?.username ?? "—"}</Text>
              </View>
              <View style={s.confirmRow}>
                <Text style={s.confirmLabel}>Account No.</Text>
                <Text style={s.confirmValue}>{resolvedUser?.accountNumber ?? "—"}</Text>
              </View>
              {!!note && (
                <View style={[s.confirmRow, s.confirmRowLast]}>
                  <Text style={s.confirmLabel}>Note</Text>
                  <Text style={s.confirmValue}>{note}</Text>
                </View>
              )}
            </View>

            <Pressable
              style={[s.nextBtn, { opacity: transferMut.isPending ? 0.7 : 1 }]}
              onPress={handleTransfer}
              disabled={transferMut.isPending}
            >
              {transferMut.isPending ? <ActivityIndicator color="#fff" /> : <Text style={s.nextBtnText}>Confirm & Send</Text>}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Send Money</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <Text style={s.label}>Recipient</Text>
          <View style={s.inputRow}>
            <Feather name="search" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
            <TextInput
              style={s.input}
              placeholder="Username or account number"
              placeholderTextColor={colors.mutedForeground}
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              returnKeyType="search"
              onSubmitEditing={handleLookup}
            />
            <Pressable style={s.lookupBtn} onPress={handleLookup} disabled={looking}>
              {looking ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.lookupBtnText}>Find</Text>}
            </Pressable>
          </View>

          {resolvedUser && (
            <View style={s.recipientCard}>
              <View style={s.recipientAvatar}>
                <Text style={s.recipientAvatarText}>{resolvedUser.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.recipientName}>{resolvedUser.name}</Text>
                <Text style={s.recipientSub}>@{resolvedUser.username} · {resolvedUser.accountNumber}</Text>
              </View>
              <Feather name="check-circle" size={20} color={colors.accent} />
            </View>
          )}

          <Text style={s.label}>Amount</Text>
          <View style={s.amountRow}>
            <Text style={s.amountPrefix}>₦</Text>
            <TextInput
              style={s.amountInput}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
          </View>

          <Text style={s.label}>Note (optional)</Text>
          <View style={s.inputRow}>
            <Feather name="message-square" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
            <TextInput
              style={s.input}
              placeholder="What's this for?"
              placeholderTextColor={colors.mutedForeground}
              value={note}
              onChangeText={setNote}
              returnKeyType="done"
            />
          </View>

          <Pressable
            style={[s.nextBtn, { opacity: !resolvedUser || !amount ? 0.5 : 1 }]}
            onPress={handleNext}
            disabled={!resolvedUser || !amount}
          >
            <Text style={s.nextBtnText}>Review Transfer</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
