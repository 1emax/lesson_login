import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { api } from '../api';

export type Role = 'student' | 'teacher';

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

  const login = async (role: Role) => {
    isLoading.value = true;
    try {
      const response = await api.post('/auth/login', { role });
      user.value = response.data;
    } catch (e) {
      console.error('Login failed', e);
    } finally {
      isLoading.value = false;
    }
  };

  const logout = () => {
    user.value = null;
  };

  return { user, isAuthenticated, isLoading, login, logout };
});
