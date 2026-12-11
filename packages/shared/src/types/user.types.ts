export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}
