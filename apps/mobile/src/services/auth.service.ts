import {
  ApiResponse,
  AuthResponse,
  ChangePasswordRequest,
  DeleteAccountRequest,
  LoginInput,
  RegisterInput,
  UpdateProfileRequest,
  UploadKycInput,
  UploadKycResponse,
  User,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export const authService = {
  async login(payload: LoginInput): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data!;
  },

  async uploadKyc(payload: UploadKycInput): Promise<UploadKycResponse> {
    const res = await apiClient.post<ApiResponse<UploadKycResponse>>('/auth/upload-kyc', payload);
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

  async changePassword(payload: ChangePasswordRequest): Promise<void> {
    await apiClient.patch('/users/change-password', payload);
  },

  async deleteAccount(payload: DeleteAccountRequest): Promise<void> {
    await apiClient.delete('/users/me', { data: payload });
  },
};
