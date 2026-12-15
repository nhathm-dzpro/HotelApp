import { UserRole } from '../constants/roles';

export type KycStatus = 'UNVERIFIED' | 'VERIFIED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  dateOfBirth?: string | null;
  cccdNumber?: string | null;
  kycStatus: KycStatus;
  kycVerifiedAt?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface UploadKycResponse {
  url: string;
  side: 'front' | 'back';
}
