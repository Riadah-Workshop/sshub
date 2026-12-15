import * as LocalAuthentication from "expo-local-authentication";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Alert, Platform } from "react-native";
import { api, ApiError, setApiToken, setUnauthorizedHandler, type Me } from "./api";
import { useI18n } from "./i18n";
import { prefs, tokens } from "./storage";

// loading: reading the saved session · locked: a saved session waits for Face ID / fingerprint
// signedOut: no session (browsing as a guest or on the welcome screen) · signedIn: ready
type Status = "loading" | "locked" | "signedOut" | "signedIn";

export type BiometricKind = "faceId" | "fingerprint" | "generic" | null;

type AuthCtx = {
  status: Status;
  user: Me | null;
  guest: boolean;
  biometric: { kind: BiometricKind; enabled: boolean };
  login: (email: string, password: string) => Promise<void>;
  register: (data: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  unlock: () => Promise<boolean>;
  forgetSavedLogin: () => Promise<void>;
  setBiometric: (on: boolean) => Promise<boolean>;
  continueAsGuest: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

async function detectBiometric(): Promise<BiometricKind> {
  if (Platform.OS === "web") return null;
  try {
    if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) return null;
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) return Platform.OS === "ios" ? "faceId" : "generic";
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) return "fingerprint";
    return "generic";
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t, lang } = useI18n();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<Me | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [guest, setGuest] = useState(false);
  const [kind, setKind] = useState<BiometricKind>(null);
  const [enabled, setEnabled] = useState(false);
  const prompt = t.app.unlock.prompt;

  const activate = useCallback(async (tok: string) => {
    setApiToken(tok);
    const { user: me } = await api<{ user: Me }>("/me");
    setToken(tok);
    setUser(me);
    setStatus("signedIn");
  }, []);

  // On launch: biometric session -> lock screen; plain session -> straight in; else signed out.
  useEffect(() => {
    (async () => {
      const [bioKind, bioOn, isGuest] = await Promise.all([detectBiometric(), prefs.biometricEnabled(), prefs.getGuest()]);
      setKind(bioKind);
      setEnabled(bioOn);
      setGuest(isGuest);
      if (bioOn) return setStatus("locked");
      const plain = await tokens.getPlain();
      if (!plain) return setStatus("signedOut");
      try {
        await activate(plain);
      } catch (e) {
        // Offline: keep the session and let screens show their own retry state.
        if (e instanceof ApiError && e.code === "unauthorized") await tokens.clear();
        setStatus(e instanceof ApiError && e.code === "offline" ? "signedIn" : "signedOut");
        if (e instanceof ApiError && e.code === "offline") {
          setApiToken(plain);
          setToken(plain);
        }
      }
    })();
  }, [activate]);

  const unlock = useCallback(async () => {
    try {
      const tok = await tokens.getBiometric(prompt);
      if (!tok) {
        // Biometrics changed on the device, so the OS invalidated the saved session.
        await tokens.clear();
        setEnabled(false);
        setStatus("signedOut");
        return false;
      }
      await activate(tok);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === "unauthorized") {
        await tokens.clear();
        setEnabled(false);
        setStatus("signedOut");
      }
      return false; // cancelled or failed: stay on the lock screen
    }
  }, [activate, prompt]);

  // The server no longer accepts the saved session: forget it and show the signed-out screens.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setApiToken(null);
      setToken(null);
      setUser(null);
      setEnabled(false);
      setStatus("signedOut");
      void tokens.clear();
      Alert.alert(t.app.account.sessionEndedTitle, t.app.account.sessionEnded);
    });
    return () => setUnauthorizedHandler(null);
  }, [t]);

  const forgetSavedLogin = useCallback(async () => {
    await tokens.clear();
    setEnabled(false);
    setApiToken(null);
    setStatus("signedOut");
  }, []);

  const signIn = useCallback(
    async (path: string, body: Record<string, unknown>) => {
      const res = await api<{ token: string; user: Me }>(path, { method: "POST", body });
      await tokens.clear();
      await tokens.save(res.token, false, prompt);
      setEnabled(false);
      setApiToken(res.token);
      setToken(res.token);
      setUser(res.user);
      setStatus("signedIn");
      await prefs.setGuest(false);
      setGuest(false);
    },
    [prompt],
  );

  const login = useCallback((email: string, password: string) => signIn("/auth/login", { email, password }), [signIn]);
  const register = useCallback((data: Record<string, unknown>) => signIn("/auth/register", { ...data, locale: lang }), [signIn, lang]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Signing out locally is enough if the server can't be reached.
    }
    await tokens.clear();
    setApiToken(null);
    setToken(null);
    setUser(null);
    setEnabled(false);
    setStatus("signedOut");
  }, []);

  // Moves the current session between the plain and the biometric-protected slot.
  const setBiometric = useCallback(
    async (on: boolean) => {
      if (!token) return false;
      if (on) {
        const check = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: t.app.common.cancel });
        if (!check.success) return false;
        await tokens.clear();
        await tokens.save(token, true, prompt);
        setEnabled(true);
        return true;
      }
      await tokens.clear();
      await tokens.save(token, false, prompt);
      setEnabled(false);
      return true;
    },
    [token, prompt, t],
  );

  const continueAsGuest = useCallback(async () => {
    await prefs.setGuest(true);
    setGuest(true);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const { user: me } = await api<{ user: Me }>("/me");
    setUser(me);
  }, [token]);

  const value = useMemo<AuthCtx>(
    () => ({
      status,
      user,
      guest,
      biometric: { kind, enabled },
      login,
      register,
      logout,
      unlock,
      forgetSavedLogin,
      setBiometric,
      continueAsGuest,
      refreshUser,
    }),
    [status, user, guest, kind, enabled, login, register, logout, unlock, forgetSavedLogin, setBiometric, continueAsGuest, refreshUser],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
