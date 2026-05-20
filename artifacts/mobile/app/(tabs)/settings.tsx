import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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

import { useUpdateMe } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { user, logout } = useAuth();
  const updateMut = useUpdateMe();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateMut.mutateAsync({ data: { fullName } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditing(false);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to save");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  };

  const initials = (user?.fullName ?? "?").split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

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
    title: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground },
    scroll: { flex: 1 },
    profileSection: { alignItems: "center", paddingVertical: 32 },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },
    avatarText: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff" },
    profileName: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    profileEmail: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 4 },
    profileBadge: {
      marginTop: 8,
      paddingHorizontal: 12,
      paddingVertical: 4,
      backgroundColor: colors.primary + "20",
      borderRadius: 20,
    },
    profileBadgeText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.primary, textTransform: "capitalize" },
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
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    rowLast: { borderBottomWidth: 0 },
    rowIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.muted, justifyContent: "center", alignItems: "center", marginRight: 12 },
    rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: colors.foreground },
    rowValue: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    editRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      gap: 10,
    },
    editInput: {
      flex: 1,
      height: 40,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 10,
      paddingHorizontal: 12,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      backgroundColor: colors.muted,
    },
    saveBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
    saveBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
    logoutRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
    },
    logoutIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.destructive + "20", justifyContent: "center", alignItems: "center", marginRight: 12 },
    logoutText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.destructive },
    pb: { height: 100 },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Settings</Text>
      </View>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <View style={s.profileSection}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.profileName}>{user?.fullName ?? "User"}</Text>
          <Text style={s.profileEmail}>{user?.email ?? ""}</Text>
          <View style={s.profileBadge}>
            <Text style={s.profileBadgeText}>{user?.userType ?? "personal"}</Text>
          </View>
        </View>

        {/* Account info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Account</Text>
          <View style={s.card}>
            {editing ? (
              <View style={s.editRow}>
                <TextInput
                  style={s.editInput}
                  value={fullName}
                  onChangeText={setFullName}
                  autoFocus
                  placeholder="Full name"
                  placeholderTextColor={colors.mutedForeground}
                />
                <Pressable style={[s.saveBtn, { opacity: saving ? 0.7 : 1 }]} onPress={handleSave} disabled={saving}>
                  {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.saveBtnText}>Save</Text>}
                </Pressable>
                <Pressable onPress={() => { setEditing(false); setFullName(user?.fullName ?? ""); }}>
                  <Feather name="x" size={20} color={colors.mutedForeground} />
                </Pressable>
              </View>
            ) : (
              <Pressable style={s.row} onPress={() => setEditing(true)}>
                <View style={s.rowIcon}>
                  <Feather name="user" size={18} color={colors.primary} />
                </View>
                <Text style={s.rowLabel}>Full Name</Text>
                <Text style={s.rowValue}>{user?.fullName ?? ""}</Text>
                <Feather name="edit-2" size={14} color={colors.mutedForeground} style={{ marginLeft: 8 }} />
              </Pressable>
            )}
            <View style={[s.row]}>
              <View style={s.rowIcon}>
                <Feather name="mail" size={18} color={colors.primary} />
              </View>
              <Text style={s.rowLabel}>Email</Text>
              <Text style={s.rowValue} numberOfLines={1}>{user?.email ?? ""}</Text>
            </View>
            <View style={[s.row, s.rowLast]}>
              <View style={s.rowIcon}>
                <Feather name="briefcase" size={18} color={colors.primary} />
              </View>
              <Text style={s.rowLabel}>Account Type</Text>
              <Text style={[s.rowValue, { textTransform: "capitalize" }]}>{user?.userType ?? "personal"}</Text>
            </View>
          </View>
        </View>

        {/* App info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>App</Text>
          <View style={s.card}>
            <View style={s.row}>
              <View style={s.rowIcon}>
                <Feather name="shield" size={18} color={colors.accent} />
              </View>
              <Text style={s.rowLabel}>Tax Jurisdiction</Text>
              <Text style={s.rowValue}>Nigeria (FIRS)</Text>
            </View>
            <View style={[s.row, s.rowLast]}>
              <View style={s.rowIcon}>
                <Feather name="info" size={18} color={colors.muted} />
              </View>
              <Text style={s.rowLabel}>Version</Text>
              <Text style={s.rowValue}>1.0.0</Text>
            </View>
          </View>
        </View>

        {/* Sign out */}
        <View style={s.section}>
          <View style={s.card}>
            <Pressable style={s.logoutRow} onPress={handleLogout}>
              <View style={s.logoutIcon}>
                <Feather name="log-out" size={18} color={colors.destructive} />
              </View>
              <Text style={s.logoutText}>Sign Out</Text>
            </Pressable>
          </View>
        </View>

        <View style={s.pb} />
      </ScrollView>
    </View>
  );
}
