import axios from 'axios';
import { create } from 'zustand';
import {
  ApiResponse,
  ChangePasswordRequest,
  DeleteAccountRequest,
  LoginInput,
  RegisterInput,
  UpdateProfileRequest,
  User,
} from '@hotel-booking/shared';
import { authService } from '../services/auth.service';
import { CONFIG } from '../constants/config';
import { storage } from '../utils/storage';

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    const serverMsg = error.response?.data?.message;
    if (serverMsg) return serverMsg;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  isUpdatingProfile: boolean;
  hydrate: () => Promise<void>;
  fetchProfile: () => Promise<User | null>;
  updateProfile: (input: UpdateProfileRequest) => Promise<User>;
  changePassword: (input: ChangePasswordRequest) => Promise<void>;
  deleteAccount: (input: DeleteAccountRequest) => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: false,
  isUpdatingProfile: false,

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

  fetchProfile: async () => {
    try {
      const user = await authService.getProfile();
      await storage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify(user));
      set({ user });
      return user;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await get().logout();
      }
      return null;
    }
  },

  updateProfile: async (input) => {
    set({ isUpdatingProfile: true });
    try {
      const user = await authService.updateProfile(input);
      await storage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify(user));
      set({ user, isUpdatingProfile: false });
      return user;
    } catch (error) {
      set({ isUpdatingProfile: false });
      throw new Error(extractErrorMessage(error, 'Cập nhật hồ sơ thất bại'));
    }
  },

  changePassword: async (input) => {
    set({ isUpdatingProfile: true });
    try {
      await authService.changePassword(input);
      set({ isUpdatingProfile: false });
    } catch (error) {
      set({ isUpdatingProfile: false });
      throw new Error(extractErrorMessage(error, 'Đổi mật khẩu thất bại'));
    }
  },

  deleteAccount: async (input) => {
    set({ isUpdatingProfile: true });
    try {
      await authService.deleteAccount(input);
      await storage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
      await storage.removeItem(CONFIG.STORAGE_KEYS.USER_DATA);
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isUpdatingProfile: false,
      });
    } catch (error) {
      set({ isUpdatingProfile: false });
      throw new Error(extractErrorMessage(error, 'Xóa tài khoản thất bại'));
    }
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
      throw new Error(extractErrorMessage(error, 'Đăng nhập thất bại'));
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
      throw new Error(extractErrorMessage(error, 'Đăng ký thất bại'));
    }
  },

  logout: async () => {
    await storage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
    await storage.removeItem(CONFIG.STORAGE_KEYS.USER_DATA);
    set({ user: null, accessToken: null, isAuthenticated: false });
  },
}));
