import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { api } from '../api';

export type Role = 'student' | 'teacher' | 'STUDENT' | 'TEACHER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarInitials: string;
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const isAuthenticated = computed(() => !!user.value);
  const isLoading = ref(false);

  // Try to restore user from a token check on app start
  const restoreSession = async () => {
    const token = localStorage.getItem('skillforge-token');
    if (!token) return false;
    
    try {
      const response = await api.get('/auth/me');
      user.value = response.data;
      return true;
    } catch (e) {
      console.error('Session restore failed', e);
      localStorage.removeItem('skillforge-token');
      return false;
    }
  };

  const login = async (payload: { email?: string; password?: string; role?: Role }) => {
    isLoading.value = true;
    try {
      const response = await api.post('/auth/login', payload);
      const { access_token, user: userData } = response.data;
      
      localStorage.setItem('skillforge-token', access_token);
      user.value = userData;
      return user.value;
    } catch (e) {
      console.error('Login failed', e);
      throw e;
    } finally {
      isLoading.value = false;
    }
  };

  const register = async (payload: { name: string; email: string; password?: string }) => {
    isLoading.value = true;
    try {
      const response = await api.post('/auth/register', payload);
      const { access_token, user: userData } = response.data;
      
      localStorage.setItem('skillforge-token', access_token);
      user.value = userData;
      return user.value;
    } catch (e) {
      console.error('Register failed', e);
      throw e;
    } finally {
      isLoading.value = false;
    }
  };

  const logout = () => {
    user.value = null;
    localStorage.removeItem('skillforge-token');
  };

  return { user, isAuthenticated, isLoading, login, register, logout, restoreSession };
});

