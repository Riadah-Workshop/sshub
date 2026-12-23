import {
  ReadexPro_300Light,
  ReadexPro_400Regular,
  ReadexPro_500Medium,
  ReadexPro_600SemiBold,
  ReadexPro_700Bold,
  useFonts,
} from "@expo-google-fonts/readex-pro";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "@/components/toast";
import { ApiError } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { colors, font } from "@/lib/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && count < 2,
    },
  },
});

function Navigator() {
  const { ready, t } = useI18n();
  const { status, guest } = useAuth();
  const busy = !ready || status === "loading";

  useEffect(() => {
    if (!busy) SplashScreen.hideAsync().catch(() => {});
  }, [busy]);

  if (busy) return null; // the native splash stays up

  const headerOptions = {
    headerTintColor: colors.navy,
    headerStyle: { backgroundColor: colors.paper },
    headerTitleStyle: { fontFamily: font.semibold, color: colors.ink },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: "minimal" as const,
  };

  const signedOut = status === "signedOut";
  return (
    <Stack screenOptions={{ ...headerOptions, contentStyle: { backgroundColor: colors.paper } }}>
      {/* A saved log-in protected by Face ID / fingerprint waits here. */}
      <Stack.Protected guard={status === "locked"} redirectTo={signedOut && !guest ? "welcome" : "(tabs)"}>
        <Stack.Screen name="unlock" options={{ headerShown: false, animation: "fade" }} />
      </Stack.Protected>

      {/* First launch: choose between browsing, logging in or creating an account. */}
      <Stack.Protected guard={signedOut && !guest} redirectTo={status === "locked" ? "unlock" : "(tabs)"}>
        <Stack.Screen name="welcome" options={{ headerShown: false, animation: "fade" }} />
      </Stack.Protected>

      <Stack.Protected guard={status !== "locked" && !(signedOut && !guest)} redirectTo={status === "locked" ? "unlock" : "welcome"}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t.app.tabs.home }} />
      </Stack.Protected>

      <Stack.Protected guard={status !== "locked"} redirectTo="unlock">
        <Stack.Screen name="project/[id]" options={{ title: "", headerTransparent: true, headerTintColor: colors.white }} />
        <Stack.Screen name="filters" options={{ presentation: "formSheet", sheetAllowedDetents: [0.85, 1], sheetGrabberVisible: true, headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={signedOut} redirectTo={status === "locked" ? "unlock" : "(tabs)"}>
        <Stack.Screen name="login" options={{ title: t.auth.loginTitle }} />
        <Stack.Screen name="register" options={{ title: t.auth.registerTitle }} />
        <Stack.Screen name="forgot-password" options={{ title: t.auth.forgot.title }} />
      </Stack.Protected>

      <Stack.Protected guard={status === "signedIn"} redirectTo={status === "locked" ? "unlock" : "login"}>
        <Stack.Screen name="biometric" options={{ presentation: "formSheet", sheetAllowedDetents: "fitToContents", sheetGrabberVisible: true, headerShown: false }} />
        <Stack.Screen name="new-project" options={{ presentation: "modal", title: t.newProject.title }} />
        <Stack.Screen name="answer/[id]" options={{ presentation: "formSheet", sheetAllowedDetents: [0.6, 1], sheetGrabberVisible: true, headerShown: false }} />
        <Stack.Screen name="advisor/[projectId]/index" options={{ title: t.advisor.title }} />
        <Stack.Screen name="advisor/[projectId]/questions" options={{ presentation: "modal", title: t.advisor.stepQuestions }} />
        <Stack.Screen name="advisor/report/[id]" options={{ title: t.advisor.title }} />
        <Stack.Screen name="settings/profile" options={{ title: t.account.profile.title }} />
        <Stack.Screen name="settings/email" options={{ title: t.account.email.title }} />
        <Stack.Screen name="settings/password" options={{ title: t.account.password.title }} />
        <Stack.Screen name="settings/delete" options={{ title: t.account.delete.title }} />
        <Stack.Screen name="settings/blocked" options={{ title: t.moderation.blockedTitle }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ReadexPro_300Light,
    ReadexPro_400Regular,
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
    ReadexPro_700Bold,
  });
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            <AuthProvider>
              <ToastProvider>
                <StatusBar style="dark" />
                <Navigator />
              </ToastProvider>
            </AuthProvider>
          </I18nProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
