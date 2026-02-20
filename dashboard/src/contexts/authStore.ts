import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  adminId: string | null;
  role: string | null;
  setAuth: (token: string, adminId: string, role: string) => void;
  clearAuth: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      adminId: null,
      role: null,

      setAuth: (token: string, adminId: string, role: string) => {
        set({ token, adminId, role });
      },

      clearAuth: () => {
        set({ token: null, adminId: null, role: null });
      },

      isAuthenticated: () => {
        const state = get();
        return !!state.token;
      },
    }),
    {
      name: 'admin-auth-storage',
    }
  )
);
