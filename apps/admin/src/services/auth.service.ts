import { ApiResponse, AuthResponse, LoginInput, User } from '@hotel-booking/shared';
import { apiClient } from './api';

export const authService = {
  async login(payload: LoginInput): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data!;
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<ApiResponse<User>>('/auth/me');
    return res.data.data!;
  },
};
