import axios from 'axios';
import { create } from 'zustand';
import { ApiResponse, LoginInput, USER_ROLES, User } from '@hotel-booking/shared';
import { ADMIN_TOKEN_KEY, ADMIN_USER_KEY } from '../services/api';
import { authService } from '../services/auth.service';

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

interface AdminAuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AdminAuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: false,

  hydrate: async () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) {
      set({ isHydrated: true });
      return;
    }

    try {
      const user = await authService.getMe();
      if (user.role !== USER_ROLES.ADMIN) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        localStorage.removeItem(ADMIN_USER_KEY);
        set({ user: null, accessToken: null, isAuthenticated: false, isHydrated: true });
        return;
      }

      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
      set({ user, accessToken: token, isAuthenticated: true, isHydrated: true });
    } catch {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      localStorage.removeItem(ADMIN_USER_KEY);
      set({ user: null, accessToken: null, isAuthenticated: false, isHydrated: true });
    }
  },

  login: async (input) => {
    set({ isLoading: true });
    try {
      const { user, accessToken } = await authService.login(input);

      if (user.role !== USER_ROLES.ADMIN) {
        set({ isLoading: false });
        throw new Error(
          'Tài khoản này không có quyền quản trị (Admin). Vui lòng đăng nhập bằng tài khoản Admin.',
        );
      }

      localStorage.setItem(ADMIN_TOKEN_KEY, accessToken);
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
      set({ user, accessToken, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw new Error(extractErrorMessage(error, 'Đăng nhập thất bại'));
    }
  },

  logout: () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
    set({ user: null, accessToken: null, isAuthenticated: false });
  },
}));
