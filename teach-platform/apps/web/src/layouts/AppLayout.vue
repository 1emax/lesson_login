<script setup lang="ts">
import { useTheme } from '../composables/useTheme';
import { useAuthStore } from '@/stores/auth';
import { Sun, Moon, LogOut, Settings, User } from '@lucide/vue';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const { isLightMode, toggleTheme } = useTheme();
const authStore = useAuthStore();
const router = useRouter();

const isProfileOpen = ref(false);
const currentLang = ref('UA');

const toggleProfile = () => {
  isProfileOpen.value = !isProfileOpen.value;
};

const logout = () => {
  authStore.logout();
  router.push('/login');
};
</script>

<template>
  <div class="app-layout">
    <!-- Topbar -->
    <header class="topbar">
      <div class="topbar-content">
        <!-- Logo -->
        <router-link :to="authStore.user?.role === 'teacher' ? '/teacher' : '/student'" class="logo">
          <span>🎯 SkillForge</span>
        </router-link>

        <!-- Navigation -->
        <nav class="topbar-nav hidden-mobile">
          <template v-if="authStore.user?.role === 'student'">
            <router-link to="/student" class="nav-link" active-class="active">Моє навчання</router-link>
          </template>
          <template v-if="authStore.user?.role === 'teacher'">
            <router-link to="/teacher" class="nav-link" active-class="active">Вчительська</router-link>
            <router-link to="/teacher/lesson/group-python-a" class="nav-link" active-class="active">Поточний урок</router-link>
          </template>
        </nav>

        <!-- Right side actions -->
        <div class="topbar-right">
          <!-- Theme Toggle -->
          <button class="btn-icon btn-ghost" @click="toggleTheme" title="Змінити тему">
            <Sun v-if="!isLightMode" :size="20" />
            <Moon v-else :size="20" />
          </button>

          <!-- Language Toggle -->
          <button class="btn-ghost btn-sm" @click="currentLang = currentLang === 'UA' ? 'RU' : 'UA'">
            🇺🇦 {{ currentLang }}
          </button>

          <!-- Profile Dropdown -->
          <div class="profile-menu-container">
            <button class="avatar avatar-md" @click="toggleProfile">
              {{ authStore.user?.avatarInitials || '👤' }}
            </button>

            <!-- Dropdown content -->
            <div v-if="isProfileOpen" class="profile-dropdown card" @click.stop>
              <div class="dropdown-header">
                <div class="font-bold">{{ authStore.user?.name || 'Гість' }}</div>
                <div class="text-xs text-muted">{{ authStore.user?.role === 'teacher' ? 'Викладач' : 'Студент' }}</div>
              </div>
              <div class="dropdown-divider"></div>
              <button class="dropdown-item">
                <User :size="16" /> Профіль
              </button>
              <button class="dropdown-item">
                <Settings :size="16" /> Налаштування
              </button>
              <div class="dropdown-divider"></div>
              <button class="dropdown-item text-error" @click="logout">
                <LogOut :size="16" /> Вийти
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="page-content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.profile-menu-container {
  position: relative;
}

.avatar {
  cursor: pointer;
  border: 2px solid transparent;
  transition: all var(--transition);
}

.avatar:hover {
  border-color: var(--accent);
}

.profile-dropdown {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  width: 200px;
  padding: 0.5rem 0;
  display: flex;
  flex-direction: column;
  z-index: 1000;
  animation: slideDown 0.2s ease;
}

.dropdown-header {
  padding: 0.5rem 1rem;
}

.dropdown-divider {
  height: 1px;
  background: var(--border);
  margin: 0.5rem 0;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: transparent;
  border: none;
  color: var(--text);
  font-family: inherit;
  font-size: 0.9rem;
  cursor: pointer;
  text-align: left;
  transition: background var(--transition);
}

.dropdown-item:hover {
  background: rgba(148, 163, 184, 0.08);
}

.text-error {
  color: var(--error);
}

.text-error:hover {
  background: var(--error-dim);
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 768px) {
  .hidden-mobile {
    display: none;
  }
}
</style>
