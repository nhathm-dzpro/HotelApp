import { useAuthStore } from '../store/authStore';

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isUpdatingProfile = useAuthStore((s) => s.isUpdatingProfile);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const logout = useAuthStore((s) => s.logout);
  const hydrate = useAuthStore((s) => s.hydrate);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  return {
    user,
    isAuthenticated,
    isHydrated,
    isLoading,
    isUpdatingProfile,
    login,
    register,
    logout,
    hydrate,
    fetchProfile,
    updateProfile,
  };
}
