<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import type { Role } from '@/stores/auth';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { User, Shield } from '@lucide/vue';

const router = useRouter();
const authStore = useAuthStore();

const handleLogin = (role: Role) => {
  authStore.login(role);
  if (role === 'student') {
    router.push('/student');
  } else {
    router.push('/teacher');
  }
};
</script>

<template>
  <div class="login-wrapper">
    <BaseCard class="login-card" glow>
      
      <div class="text-center mb-xl">
        <div class="logo text-2xl mb-sm flex justify-center items-center gap-sm">
          <span>🎯</span> SkillForge
        </div>
        <p class="text-secondary text-sm">Виберіть роль для входу в систему</p>
      </div>

      <div class="flex-col gap-md mb-lg">
        <BaseButton block size="lg" variant="primary" @click="handleLogin('student')">
          <User :size="20" /> Увійти як Студент
        </BaseButton>

        <BaseButton block size="lg" variant="secondary" @click="handleLogin('teacher')">
          <Shield :size="20" /> Увійти як Вчитель
        </BaseButton>
      </div>

      <p class="text-xs text-muted text-center mt-xl">
        Демонстраційна версія платформи. <br/>Всі дані є локальними та скидаються після оновлення сторінки.
      </p>

    </BaseCard>
  </div>
</template>

<style scoped>
.login-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

.login-card {
  width: 100%;
  padding: 3rem 2rem;
  background: rgba(13, 17, 23, 0.7);
}

.logo {
  font-weight: 800;
  background: linear-gradient(135deg, var(--accent-bright), var(--accent), #c084fc);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
</style>
