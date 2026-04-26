import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

const PIN_KEY = "offline-pos-gst-pin";

type AuthState = {
  hasPin: boolean;
  unlocked: boolean;
  loading: boolean;
  load: () => Promise<void>;
  unlock: (pin: string) => Promise<boolean>;
  setPin: (pin: string) => Promise<void>;
  lock: () => void;
};

const validPin = (pin: string) => /^\d{4,6}$/.test(pin);

export const useAuthStore = create<AuthState>((set) => ({
  hasPin: false,
  unlocked: false,
  loading: true,
  load: async () => {
    const saved = await SecureStore.getItemAsync(PIN_KEY);
    set({ hasPin: Boolean(saved), unlocked: !saved, loading: false });
  },
  unlock: async (pin: string) => {
    const saved = await SecureStore.getItemAsync(PIN_KEY);
    const ok = !saved || saved === pin;
    set({ unlocked: ok });
    return ok;
  },
  setPin: async (pin: string) => {
    if (!validPin(pin)) {
      throw new Error("PIN must be 4 to 6 digits.");
    }

    await SecureStore.setItemAsync(PIN_KEY, pin);
    set({ hasPin: true, unlocked: true });
  },
  lock: () => set({ unlocked: false })
}));
