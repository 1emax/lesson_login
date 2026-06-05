<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useAppStore } from '@/stores/app';
import { useTheme } from '@/composables/useTheme';

const router = useRouter();
const authStore = useAuthStore();
const appStore = useAppStore();
const { isLightMode, toggleTheme } = useTheme();

const activeView = ref<'login' | 'register' | 'success'>('login');
const showPassword = ref(false);

const loginEmail = ref('');
const loginPassword = ref('');

const regName = ref('');
const regEmail = ref('');
const regPassword = ref('');

const handleLogin = async () => {
  if (!loginEmail.value || !loginPassword.value) return;
  
  try {
    const user = await authStore.login({ email: loginEmail.value, password: loginPassword.value });
    if (user && (user.role === 'TEACHER' || user.role === 'teacher')) {
      router.push('/teacher');
    } else if (user) {
      router.push('/student');
    }
  } catch (e: any) {
    if (e?.response?.status === 403) {
      localStorage.setItem('skillforge-pending-email', loginEmail.value);
      router.push('/pending');
      return;
    }
    alert('Помилка входу. Перевірте email або пароль.');
  }
};

const handleRegister = async () => {
  if (!regName.value || !regEmail.value || !regPassword.value) return;

  try {
    await authStore.register({ 
      name: regName.value, 
      email: regEmail.value, 
      password: regPassword.value 
    });
    localStorage.setItem('skillforge-pending-email', regEmail.value);
    router.push('/pending');
  } catch (e) {
    alert('Помилка реєстрації. Можливо, email вже використовується.');
  }
};

const passwordStrength = computed(() => {
  const len = regPassword.value.length;
  if (len === 0) return { pct: 0, color: 'transparent', label: '' };
  if (len < 4) return { pct: 20, color: '#ef4444', label: authText.value.strengthVeryWeak };
  if (len < 6) return { pct: 40, color: '#f97316', label: authText.value.strengthWeak };
  if (len < 8) return { pct: 60, color: '#fbbf24', label: authText.value.strengthMedium };
  if (len < 12) return { pct: 80, color: '#34d399', label: authText.value.strengthGood };
  return { pct: 100, color: '#22c55e', label: authText.value.strengthExcellent };
});

const authCopy = {
  uk: {
    loginTagline: 'Платформа для навчання програмуванню',
    registerTagline: 'Створіть акаунт для навчання',
    email: 'Електронна пошта',
    password: 'Пароль',
    name: "Ім'я для відображення",
    login: 'Увійти',
    register: 'Зареєструватися',
    noAccount: 'Немає акаунту?',
    hasAccount: 'Вже є акаунт?',
    successTitle: 'Дякуємо за реєстрацію!',
    successBody: 'Очікуйте підтвердження від вчителя.',
    successNote: 'Ми повідомимо вас, коли ваш акаунт буде активовано.',
    backToLogin: '← Повернутися до входу',
    showPassword: 'Показати пароль',
    hidePassword: 'Приховати пароль',
    changeTheme: 'Змінити тему',
    strengthVeryWeak: 'Дуже слабкий',
    strengthWeak: 'Слабкий',
    strengthMedium: 'Середній',
    strengthGood: 'Хороший',
    strengthExcellent: 'Відмінний'
  },
  ru: {
    loginTagline: 'Платформа для обучения программированию',
    registerTagline: 'Создайте аккаунт для обучения',
    email: 'Электронная почта',
    password: 'Пароль',
    name: 'Имя для отображения',
    login: 'Войти',
    register: 'Зарегистрироваться',
    noAccount: 'Нет аккаунта?',
    hasAccount: 'Уже есть аккаунт?',
    successTitle: 'Спасибо за регистрацию!',
    successBody: 'Ожидайте подтверждения от учителя.',
    successNote: 'Мы сообщим вам, когда ваш аккаунт будет активирован.',
    backToLogin: '← Вернуться ко входу',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    changeTheme: 'Изменить тему',
    strengthVeryWeak: 'Очень слабый',
    strengthWeak: 'Слабый',
    strengthMedium: 'Средний',
    strengthGood: 'Хороший',
    strengthExcellent: 'Отличный'
  }
} as const;

const authText = computed(() => authCopy[appStore.locale]);
</script>

<template>
<div class="login-page">
  <div class="orb-3"></div>

  <div class="login-card">
    <!-- === LOGIN VIEW === -->
    <div v-if="activeView === 'login'" class="login-view active">
      <div class="login-logo">
        <span class="logo-icon">🎯</span>
        <h1>SkillForge</h1>
      </div>
      <p class="login-tagline">{{ authText.loginTagline }}</p>

      <form class="login-form" @submit.prevent="handleLogin">
        <div class="form-group">
          <div class="input-with-icon">
            <span class="input-icon">✉️</span>
            <input type="email" v-model="loginEmail" :placeholder="authText.email" autocomplete="email" required>
          </div>
        </div>

        <div class="form-group">
          <div class="input-with-icon">
            <span class="input-icon">🔒</span>
            <input :type="showPassword ? 'text' : 'password'" v-model="loginPassword" :placeholder="authText.password" autocomplete="current-password" required>
            <button type="button" class="password-toggle" @click="showPassword = !showPassword" :aria-label="showPassword ? authText.hidePassword : authText.showPassword">{{ showPassword ? '🙈' : '👁️' }}</button>
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-block btn-lg">
          {{ authText.login }}
        </button>
      </form>

      <div class="login-switch">
        {{ authText.noAccount }} <a @click.prevent="activeView = 'register'">{{ authText.register }} →</a>
      </div>

      <div class="login-footer">
        <div class="flex items-center gap-md" style="justify-content:center;">
          <div class="lang-toggle">
            <button type="button" :class="{ active: appStore.locale === 'uk' }" @click="appStore.setLocale('uk')">🇺🇦 UA</button>
            <button type="button" :class="{ active: appStore.locale === 'ru' }" @click="appStore.setLocale('ru')">RU</button>
          </div>
          <button type="button" class="theme-toggle" @click="toggleTheme" :aria-label="authText.changeTheme">
            <span class="theme-icon">{{ isLightMode ? '☀️' : '🌙' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- === REGISTER VIEW === -->
    <div v-else-if="activeView === 'register'" class="login-view active">
      <div class="login-logo">
        <span class="logo-icon">🎯</span>
        <h1>SkillForge</h1>
      </div>
      <p class="login-tagline">{{ authText.registerTagline }}</p>

      <form class="login-form" @submit.prevent="handleRegister">
        <div class="form-group">
          <div class="input-with-icon">
            <span class="input-icon">👤</span>
            <input type="text" v-model="regName" :placeholder="authText.name" autocomplete="name" required>
          </div>
        </div>

        <div class="form-group">
          <div class="input-with-icon">
            <span class="input-icon">✉️</span>
            <input type="email" v-model="regEmail" :placeholder="authText.email" autocomplete="email" required>
          </div>
        </div>

        <div class="form-group">
          <div class="input-with-icon">
            <span class="input-icon">🔒</span>
            <input :type="showPassword ? 'text' : 'password'" v-model="regPassword" :placeholder="authText.password" autocomplete="new-password" required>
            <button type="button" class="password-toggle" @click="showPassword = !showPassword" :aria-label="showPassword ? authText.hidePassword : authText.showPassword">{{ showPassword ? '🙈' : '👁️' }}</button>
          </div>
          <div class="strength-bar">
            <div class="strength-bar-fill" :style="{ width: passwordStrength.pct + '%', background: passwordStrength.color }"></div>
          </div>
          <span class="text-xs text-muted" :style="{ color: passwordStrength.color }">{{ passwordStrength.label }}</span>
        </div>

        <button type="submit" class="btn btn-primary btn-block btn-lg">
          {{ authText.register }}
        </button>
      </form>

      <div class="login-switch">
        {{ authText.hasAccount }} <a @click.prevent="activeView = 'login'">{{ authText.login }} →</a>
      </div>

      <div class="login-footer">
        <div class="lang-toggle">
          <button type="button" :class="{ active: appStore.locale === 'uk' }" @click="appStore.setLocale('uk')">🇺🇦 UA</button>
          <button type="button" :class="{ active: appStore.locale === 'ru' }" @click="appStore.setLocale('ru')">RU</button>
        </div>
      </div>
    </div>

    <!-- === SUCCESS VIEW === -->
    <div v-else class="login-view active">
      <div class="success-state">
        <span class="success-icon">🎉</span>
        <h2>{{ authText.successTitle }}</h2>
        <p>{{ authText.successBody }}</p>
        <p class="text-muted text-sm mt-md">{{ authText.successNote }}</p>
        <div class="mt-lg">
          <button class="btn btn-secondary" @click.prevent="activeView = 'login'">{{ authText.backToLogin }}</button>
        </div>
      </div>
    </div>
  </div>
</div>
</template>

<style scoped>
/* --- Login-specific styles --- */
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  padding: 2rem 1rem;
  width: 100%;
}

/* Animated background orbs */
.login-page::before,
.login-page::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.35;
  z-index: 0;
  pointer-events: none;
}
.login-page::before {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, #6366f1 0%, transparent 70%);
  top: -150px;
  right: -100px;
  animation: float 20s ease-in-out infinite;
}
.login-page::after {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, #7c3aed 0%, transparent 70%);
  bottom: -120px;
  left: -80px;
  animation: float 25s ease-in-out infinite reverse;
}

.orb-3 {
  position: absolute;
  width: 300px;
  height: 300px;
  border-radius: 50%;
  background: radial-gradient(circle, #ec4899 0%, transparent 70%);
  filter: blur(80px);
  opacity: 0.2;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation: float 30s ease-in-out infinite;
  z-index: 0;
  pointer-events: none;
}

.login-card {
  background: rgba(17, 24, 39, 0.55);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(148, 163, 184, 0.1);
  border-radius: var(--radius-2xl);
  padding: 2.5rem 2.25rem;
  width: 100%;
  max-width: 420px;
  position: relative;
  z-index: 1;
  animation: slideUp 0.5s ease;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
}

.login-logo {
  text-align: center;
  margin-bottom: 0.5rem;
}
.login-logo .logo-icon { font-size: 2.5rem; display: block; margin-bottom: 0.5rem; }
.login-logo h1 {
  font-size: 1.75rem;
  background: linear-gradient(135deg, #a5b4fc, #818cf8, #c084fc);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}
.login-tagline {
  text-align: center;
  color: var(--text-muted);
  font-size: 0.9rem;
  margin-bottom: 2rem;
}

.login-form .form-group { margin-bottom: 1.15rem; }

.login-form .input-with-icon input {
  padding-left: 2.75rem;
  height: 48px;
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.5);
  width: 100%;
  border: 1px solid var(--border);
  color: var(--text);
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
}
.login-form .input-with-icon input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-glow);
}

.login-form .btn-primary {
  height: 48px;
  font-size: 1rem;
  border-radius: var(--radius-md);
}

.login-switch {
  text-align: center;
  margin-top: 1.5rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}
.login-switch a {
  color: var(--accent-bright);
  font-weight: 600;
  cursor: pointer;
}
.login-switch a:hover { text-decoration: underline; }

.login-footer {
  text-align: center;
  margin-top: 2rem;
}

.login-footer > .lang-toggle {
  display: inline-flex;
}

/* --- Views transition --- */
.login-view {
  animation: fadeIn 0.35s ease;
}

/* --- Post-register state --- */
.success-state {
  text-align: center;
  padding: 1.5rem 0;
}
.success-state .success-icon {
  font-size: 4rem;
  display: block;
  margin-bottom: 1rem;
  animation: float 3s ease-in-out infinite;
}
.success-state h2 { margin-bottom: 0.75rem; color: var(--text-bright); }
.success-state p { color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 0; }

@keyframes float {
  0% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-20px) rotate(5deg); }
  100% { transform: translateY(0px) rotate(0deg); }
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.theme-toggle {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.25rem;
}

.lang-toggle {
  display: flex;
  background: rgba(6, 9, 15, 0.5);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  overflow: hidden;
}
.lang-toggle button {
  background: none;
  border: none;
  color: var(--text-muted);
  padding: 0.25rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition);
}
.lang-toggle button.active {
  background: rgba(148, 163, 184, 0.15);
  color: var(--text-bright);
}
</style>
