import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '@/lib/api';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  onboardingCompleted: boolean;
  monthlyIncome?: number;
  monthlyExpenses?: number;
  age?: number;
  riskProfile?: string;
  city?: string;
  occupation?: string;
  dependents?: number;
  partnerId?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  setToken: (token: string) => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        const { data } = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', data.token);
        set({ user: data.user, token: data.token, isLoading: false });
      },

      register: async (email, password, name) => {
        set({ isLoading: true });
        const { data } = await api.post('/auth/register', { email, password, name });
        localStorage.setItem('token', data.token);
        set({ user: data.user, token: data.token, isLoading: false });
      },

      logout: () => {
        localStorage.removeItem('token');
        set({ user: null, token: null });
      },

      setToken: async (token) => {
        localStorage.setItem('token', token);
        const { data } = await api.get('/auth/me');
        set({ user: data.user, token });
      },

      updateUser: (data) => set((state) => ({ user: state.user ? { ...state.user, ...data } : null })),
    }),
    { name: 'auth-storage', partialize: (state) => ({ token: state.token, user: state.user }) }
  )
);
