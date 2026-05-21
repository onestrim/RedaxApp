import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

type UserType = "personal" | "business" | "freelancer";

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [userType, setUserType] = useState<UserType>("personal");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const userTypes: { value: UserType; label: string; icon: string }[] = [
    { value: "personal", label: "Personal", icon: "user" },
    { value: "freelancer", label: "Freelancer", icon: "briefcase" },
    { value: "business", label: "Business", icon: "trending-up" },
  ];

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register({
        name: fullName.trim(),
        username: username.trim() || undefined,
        email: email.trim(),
        password,
        userType,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      if (msg.includes("409") || msg.toLowerCase().includes("exist")) {
        setError(msg.toLowerCase().includes("username") ? "Username already taken" : "Email already in use");
      } else {
        setError(msg);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: insets.top + 16,
      paddingBottom: insets.bottom + 40,
    },
    back: { marginBottom: 24 },
    heading: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 4 },
    subheading: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginBottom: 28 },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 6 },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.muted,
      marginBottom: 16,
      paddingHorizontal: 12,
    },
    input: { flex: 1, height: 48, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground },
    typeRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
    typeBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", gap: 4 },
    typeBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary + "15" },
    typeBtnText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    typeBtnTextActive: { color: colors.primary },
    error: { backgroundColor: "#fee2e2", borderRadius: 8, padding: 12, marginBottom: 16 },
    errorText: { color: "#dc2626", fontSize: 13, fontFamily: "Inter_500Medium" },
    btn: { backgroundColor: colors.primary, borderRadius: 12, height: 52, justifyContent: "center", alignItems: "center", marginTop: 4 },
    btnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
    footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
    footerText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    footerLink: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primary },
    hint: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: -10, marginBottom: 14, marginLeft: 2 },
  });

  return (
    <View style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={s.back} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color={colors.foreground} />
          </TouchableOpacity>

          <Text style={s.heading}>Create account</Text>
          <Text style={s.subheading}>Join Redax and track your finances</Text>

          {!!error && <View style={s.error}><Text style={s.errorText}>{error}</Text></View>}

          <Text style={s.label}>Account type</Text>
          <View style={s.typeRow}>
            {userTypes.map(t => (
              <Pressable key={t.value} style={[s.typeBtn, userType === t.value && s.typeBtnActive]} onPress={() => setUserType(t.value)}>
                <Feather name={t.icon as never} size={20} color={userType === t.value ? colors.primary : colors.mutedForeground} />
                <Text style={[s.typeBtnText, userType === t.value && s.typeBtnTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.label}>Full name</Text>
          <View style={s.inputRow}>
            <Feather name="user" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
            <TextInput style={s.input} placeholder="Adebayo Okafor" placeholderTextColor={colors.mutedForeground} value={fullName} onChangeText={setFullName} autoCapitalize="words" returnKeyType="next" />
          </View>

          <Text style={s.label}>Username</Text>
          <View style={s.inputRow}>
            <Feather name="at-sign" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
            <TextInput style={s.input} placeholder="adebayo (optional)" placeholderTextColor={colors.mutedForeground} value={username} onChangeText={t => setUsername(t.toLowerCase().replace(/[^a-z0-9_]/g, ""))} autoCapitalize="none" returnKeyType="next" />
          </View>
          <Text style={s.hint}>Leave blank to auto-generate. Used for receiving money.</Text>

          <Text style={s.label}>Email</Text>
          <View style={s.inputRow}>
            <Feather name="mail" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
            <TextInput style={s.input} placeholder="you@example.com" placeholderTextColor={colors.mutedForeground} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" returnKeyType="next" />
          </View>

          <Text style={s.label}>Password</Text>
          <View style={s.inputRow}>
            <Feather name="lock" size={18} color={colors.mutedForeground} style={{ marginRight: 8 }} />
            <TextInput style={s.input} placeholder="At least 8 characters" placeholderTextColor={colors.mutedForeground} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} returnKeyType="done" onSubmitEditing={handleRegister} />
            <Pressable style={{ padding: 8 }} onPress={() => setShowPassword(p => !p)}>
              <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <Pressable style={({ pressed }) => [s.btn, { opacity: pressed || loading ? 0.8 : 1 }]} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Create Account</Text>}
          </Pressable>

          <View style={s.footer}>
            <Text style={s.footerText}>Already have an account? </Text>
            <Pressable onPress={() => router.replace("/auth/login")}>
              <Text style={s.footerLink}>Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
