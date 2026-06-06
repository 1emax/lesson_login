<script setup lang="ts">
import { useTheme } from '../composables/useTheme';
import { useAuthStore } from '@/stores/auth';
import { useTeacherStore } from '@/stores/teacher';
import { useAppStore } from '@/stores/app';
import { useI18n } from '@/composables/useI18n';
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';

const { isLightMode, toggleTheme } = useTheme();
const authStore = useAuthStore();
const teacherStore = useTeacherStore();
const appStore = useAppStore();
const { t } = useI18n();
const router = useRouter();

const isProfileOpen = ref(false);
const isNotificationsOpen = ref(false);
const role = computed(() => authStore.user?.role?.toString().toUpperCase());
const homeRoute = computed(() => role.value === 'TEACHER' ? '/teacher' : '/student');
const defaultLiveLessonRoute = '/teacher/lesson/g_python_a';

const toggleProfile = (e: Event) => {
  e.stopPropagation();
  isProfileOpen.value = !isProfileOpen.value;
  isNotificationsOpen.value = false;
};

const toggleNotifications = async (e: Event) => {
  e.stopPropagation();
  isNotificationsOpen.value = !isNotificationsOpen.value;
  isProfileOpen.value = false;
  if (isNotificationsOpen.value && role.value === 'TEACHER') {
    await teacherStore.fetchNotifications();
  }
};

const unreadNotificationsCount = computed(() => {
  if (role.value !== 'TEACHER') return 0;
  return teacherStore.notifications.filter(n => n.unread).length;
});

const handleNotifClick = (item: any) => {
  isNotificationsOpen.value = false;
  if (item.id.startsWith('unlock_')) {
    router.push('/teacher');
  } else if (item.id.startsWith('help_') || item.id.startsWith('stuck_') || item.id.startsWith('comp_')) {
    router.push(defaultLiveLessonRoute);
  }
};

const logout = () => {
  authStore.logout();
  router.push('/login');
};

onMounted(async () => {
  if (role.value === 'TEACHER') {
    await teacherStore.fetchNotifications();
  }
  // Global click event to close dropdowns when clicking outside
  document.addEventListener('click', () => {
    isProfileOpen.value = false;
    isNotificationsOpen.value = false;
  });
});
</script>

<template>
  <div class="app-layout">
    <!-- Topbar -->
    <header class="topbar">
      <div class="topbar-content">
        <!-- Logo -->
        <router-link :to="homeRoute" class="logo">
          🎯 SkillForge
        </router-link>

        <!-- Navigation -->
        <nav class="topbar-nav hidden-mobile">
          <template v-if="role === 'STUDENT'">
            <router-link to="/student" class="nav-link" active-class="active">{{ t('nav.student') }}</router-link>
          </template>
          <template v-if="role === 'TEACHER'">
            <router-link to="/teacher" class="nav-link" active-class="active">{{ t('nav.teacher') }}</router-link>
            <router-link to="/teacher/users" class="nav-link" active-class="active">{{ t('nav.students') }}</router-link>
            <router-link to="/teacher/courses" class="nav-link" active-class="active">{{ t('nav.courses') }}</router-link>
            <router-link to="/teacher/ai-generator" class="nav-link" active-class="active">{{ t('nav.aiGenerator') }}</router-link>
            <router-link :to="defaultLiveLessonRoute" class="nav-link" active-class="active">{{ t('nav.lesson') }}</router-link>
            <router-link to="/teacher/homework" class="nav-link" active-class="active">{{ t('nav.homework') }}</router-link>
            <router-link to="/teacher/analytics/ai" class="nav-link" active-class="active">{{ t('nav.analytics') }}</router-link>
          </template>
        </nav>

        <!-- Right side actions -->
        <div class="topbar-right">
          <!-- Theme Toggle -->
          <button class="theme-toggle" @click="toggleTheme" aria-label="Змінити тему">
            <span class="theme-icon">{{ isLightMode ? '☀️' : '🌙' }}</span>
          </button>

          <!-- Language Toggle -->
          <div class="lang-toggle">
            <button :class="{ active: appStore.locale === 'uk' }" @click="appStore.setLocale('uk')">UA</button>
            <button :class="{ active: appStore.locale === 'ru' }" @click="appStore.setLocale('ru')">RU</button>
          </div>

          <!-- Notification Bell -->
          <div v-if="role === 'TEACHER'" style="position:relative;" id="notifWrapper" @click.stop>
            <button class="notification-btn" @click="toggleNotifications">
              🔔
              <span v-if="unreadNotificationsCount > 0" class="notif-count">{{ unreadNotificationsCount }}</span>
            </button>

            <!-- Dropdown content -->
            <div class="notif-dropdown" :class="{ open: isNotificationsOpen }">
              <div 
                v-for="item in teacherStore.notifications" 
                :key="item.id" 
                class="notif-item"
                :class="{ 'notif-unread': item.unread }"
                @click="handleNotifClick(item)"
              >
                <span class="notif-icon">{{ item.icon }}</span>
                <div>
                  <div class="notif-text" v-html="item.text"></div>
                  <div class="notif-time">{{ new Date(item.time).toLocaleTimeString('uk-UA', {hour: '2-digit', minute:'2-digit'}) }}</div>
                </div>
              </div>
              <div v-if="teacherStore.notifications.length === 0" class="notif-item text-center">
                <div class="notif-text">{{ t('teacher.notif.empty') }}</div>
              </div>
            </div>
          </div>

          <!-- Profile Dropdown -->
          <div class="dropdown" id="profileDropdown" @click.stop>
            <button class="dropdown-trigger" @click="toggleProfile">
              <div class="avatar avatar-sm" style="background: linear-gradient(135deg, #ec4899, #a855f7);">
                {{ authStore.user?.avatarInitials || 'ІВ' }}
              </div>
              <span>{{ authStore.user?.name || 'Інна' }}</span>
              <span style="font-size:0.7rem">▾</span>
            </button>
            <div class="dropdown-menu" :class="{ open: isProfileOpen }">
              <button class="dropdown-item">👤 {{ t('common.settings') }}</button>
              <button class="dropdown-item">⚙️ {{ t('common.settings') }}</button>
              <div class="dropdown-separator"></div>
              <button class="dropdown-item text-error" @click="logout">🚪 {{ t('common.logout') }}</button>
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
/* Scoped adjustments to guarantee absolute layout alignment with pages design */
.notif-dropdown {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  width: 320px;
  background: var(--bg-card-solid);
  border: 1px solid var(--border-hover);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-4px);
  transition: all var(--transition);
  z-index: 200;
  padding: 0.5rem;
  max-height: 400px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
.notif-dropdown.open { 
  opacity: 1; 
  visibility: visible; 
  transform: translateY(0); 
}
.notif-item {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: var(--radius-sm);
  transition: background var(--transition);
  cursor: pointer;
  text-align: left;
}
.notif-item:hover { 
  background: rgba(148,163,184,0.06); 
}
.notif-icon { 
  font-size: 1.1rem; 
  flex-shrink: 0; 
}
.notif-text { 
  font-size: 0.8rem; 
  color: var(--text-secondary); 
  line-height: 1.4;
}
.notif-text :deep(strong) { 
  color: var(--text-bright); 
}
.notif-time { 
  font-size: 0.7rem; 
  color: var(--text-dim); 
  margin-top: 0.2rem; 
}
.notif-unread { 
  background: var(--accent-dim); 
}

@media (max-width: 768px) {
  .hidden-mobile {
    display: none;
  }
}
</style>
