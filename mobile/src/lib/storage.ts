import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Everything is kept in the iOS Keychain / Android Keystore. On web (used only for
// development and automated tests) it falls back to localStorage.
const isWeb = Platform.OS === "web";

const PLAIN: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

async function get(key: string, options: SecureStore.SecureStoreOptions = PLAIN) {
  if (isWeb) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key, options);
}
async function set(key: string, value: string, options: SecureStore.SecureStoreOptions = PLAIN) {
  if (isWeb) return void globalThis.localStorage?.setItem(key, value);
  return SecureStore.setItemAsync(key, value, options);
}
async function del(key: string, options: SecureStore.SecureStoreOptions = PLAIN) {
  if (isWeb) return void globalThis.localStorage?.removeItem(key);
  return SecureStore.deleteItemAsync(key, options);
}

const KEYS = {
  session: "sshub.session",
  // Same session token, but readable only after Face ID / fingerprint succeeds.
  sessionBio: "sshub.session.bio",
  biometric: "sshub.biometric",
  lang: "sshub.lang",
  guest: "sshub.guest",
} as const;

export const prefs = {
  getLang: () => get(KEYS.lang),
  setLang: (lang: string) => set(KEYS.lang, lang),
  getGuest: async () => (await get(KEYS.guest)) === "1",
  setGuest: (on: boolean) => (on ? set(KEYS.guest, "1") : del(KEYS.guest)),
  biometricEnabled: async () => (await get(KEYS.biometric)) === "1",
};

export const tokens = {
  // Plain session: stays signed in without a prompt.
  getPlain: () => get(KEYS.session),

  // Biometric session: the OS shows Face ID / fingerprint before releasing it.
  // Returns null if missing, or if the device's biometrics changed (the OS invalidates the key).
  getBiometric: (prompt: string) =>
    get(KEYS.sessionBio, { ...PLAIN, requireAuthentication: true, authenticationPrompt: prompt }),

  async save(token: string, biometric: boolean, prompt: string) {
    if (biometric && !isWeb) {
      await set(KEYS.sessionBio, token, { ...PLAIN, requireAuthentication: true, authenticationPrompt: prompt });
      await set(KEYS.biometric, "1");
      await del(KEYS.session);
    } else {
      await set(KEYS.session, token);
    }
  },

  async clear() {
    await Promise.all([del(KEYS.session), del(KEYS.sessionBio, { ...PLAIN, requireAuthentication: true }), del(KEYS.biometric)]);
  },
};
