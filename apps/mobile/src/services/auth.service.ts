import {
  ApiResponse,
  AuthResponse,
  LoginInput,
  RegisterInput,
  UpdateProfileRequest,
  User,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export const authService = {
  async login(payload: LoginInput): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data!;
  },

  async register(payload: RegisterInput): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', payload);
    return res.data.data!;
  },

  async getProfile(): Promise<User> {
    const res = await apiClient.get<ApiResponse<User>>('/users/me');
    return res.data.data!;
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<User> {
    const res = await apiClient.patch<ApiResponse<User>>('/users/me', payload);
    return res.data.data!;
  },
};
