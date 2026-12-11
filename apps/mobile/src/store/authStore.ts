import { create } from 'zustand';
import { LoginInput, RegisterInput, User } from '@hotel-booking/shared';
import { authService } from '../services/auth.service';
import { CONFIG } from '../constants/config';
import { storage } from '../utils/storage';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: false,

  hydrate: async () => {
    try {
      const token = await storage.getItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
      const userJson = await storage.getItem(CONFIG.STORAGE_KEYS.USER_DATA);
      if (token && userJson) {
        set({
          accessToken: token,
          user: JSON.parse(userJson) as User,
          isAuthenticated: true,
          isHydrated: true,
        });
        return;
      }
    } catch {
      // Ignore storage read error
    }
    set({ isHydrated: true });
  },

  login: async (input) => {
    set({ isLoading: true });
    try {
      const { user, accessToken } = await authService.login(input);
      await storage.setItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN, accessToken);
      await storage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify(user));
      set({ user, accessToken, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (input) => {
    set({ isLoading: true });
    try {
      const { user, accessToken } = await authService.register(input);
      await storage.setItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN, accessToken);
      await storage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify(user));
      set({ user, accessToken, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    await storage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
    await storage.removeItem(CONFIG.STORAGE_KEYS.USER_DATA);
    set({ user: null, accessToken: null, isAuthenticated: false });
  },
}));
