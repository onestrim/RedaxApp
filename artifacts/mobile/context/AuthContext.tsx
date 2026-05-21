import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { createContext, useContext, useEffect, useState } from "react";
import {
  setAuthTokenGetter,
  setBaseUrl,
  useGetMe,
  useLogin,
  useLogout,
  useRegister,
  getGetMeQueryKey,
  useDeleteMe,
  useRegisterPushToken,
} from "@workspace/api-client-react";
import type { User, LoginInput, RegisterInput } from "@workspace/api-client-react";
import { registerForPushNotificationsAsync } from "@/app/_layout";

const TOKEN_KEY = "taxtrackr_token";

setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);
setAuthTokenGetter(async () => {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
});

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  token: string | null;
  login: (data: LoginInput) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    AsyncStorage.getItem(TOKEN_KEY).then(t => {
      setToken(t);
      setTokenLoaded(true);
    });
  }, []);

  const { data: user, isLoading: userLoading } = useGetMe({
    query: {
      enabled: !!token && tokenLoaded,
      queryKey: getGetMeQueryKey(),
      retry: false,
    },
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();
  const deleteMeMutation = useDeleteMe();
  const registerPushTokenMutation = useRegisterPushToken();

  const registerPushToken = async () => {
    try {
      const expoPushToken = await registerForPushNotificationsAsync();
      if (expoPushToken) {
        await registerPushTokenMutation.mutateAsync({
          data: { token: expoPushToken, platform: "expo" },
        });
      }
    } catch {
      // non-fatal — notifications may not be available in all environments
    }
  };

  const handleLogin = async (data: LoginInput) => {
    const res = await loginMutation.mutateAsync({ data });
    await AsyncStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    queryClient.setQueryData(getGetMeQueryKey(), res.user);
    router.replace("/" as never);
    registerPushToken();
  };

  const handleRegister = async (data: RegisterInput) => {
    const res = await registerMutation.mutateAsync({ data });
    await AsyncStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    queryClient.setQueryData(getGetMeQueryKey(), res.user);
    router.replace("/" as never);
    registerPushToken();
  };

  const handleLogout = async () => {
    try {
      if (token) await logoutMutation.mutateAsync();
    } finally {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setToken(null);
      queryClient.setQueryData(getGetMeQueryKey(), null);
      router.replace("/auth/login");
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteMeMutation.mutateAsync();
    } finally {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setToken(null);
      queryClient.setQueryData(getGetMeQueryKey(), null);
      router.replace("/auth/login");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading: !tokenLoaded || userLoading,
        isAdmin: !!user?.isAdmin,
        token,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
        deleteAccount: handleDeleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
