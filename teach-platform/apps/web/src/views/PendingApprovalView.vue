<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const pendingEmail = computed(() => localStorage.getItem('skillforge-pending-email') || '');

const backToLogin = () => {
  router.push('/login');
};
</script>

<template>
  <div class="pending-page">
    <div class="pending-card">
      <div class="pending-mark">⏳</div>
      <h1>Акаунт очікує підтвердження</h1>
      <p class="pending-copy">
        Вчитель має перевірити заявку і додати вас до групи. Після підтвердження ви зможете увійти та побачити свої курси.
      </p>

      <div v-if="pendingEmail" class="pending-email">
        {{ pendingEmail }}
      </div>

      <div class="pending-steps">
        <div class="pending-step">
          <span>1</span>
          <p>Не створюйте другий акаунт з іншим email.</p>
        </div>
        <div class="pending-step">
          <span>2</span>
          <p>Напишіть вчителю, якщо ви зареєструвалися перед уроком.</p>
        </div>
        <div class="pending-step">
          <span>3</span>
          <p>Після підтвердження поверніться на сторінку входу.</p>
        </div>
      </div>

      <button class="btn btn-primary btn-block" type="button" @click="backToLogin">
        Повернутися до входу
      </button>
    </div>
  </div>
</template>

<style scoped>
.pending-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
  position: relative;
  overflow: hidden;
}

.pending-page::before,
.pending-page::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.28;
  pointer-events: none;
}

.pending-page::before {
  width: 460px;
  height: 460px;
  top: -140px;
  right: -90px;
  background: radial-gradient(circle, #6366f1 0%, transparent 70%);
}

.pending-page::after {
  width: 380px;
  height: 380px;
  bottom: -120px;
  left: -80px;
  background: radial-gradient(circle, #ec4899 0%, transparent 70%);
}

.pending-card {
  width: 100%;
  max-width: 480px;
  position: relative;
  z-index: 1;
  background: rgba(17, 24, 39, 0.62);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: var(--radius-2xl);
  padding: 2.5rem 2.25rem;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
  text-align: center;
  backdrop-filter: blur(20px);
}

.pending-mark {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.pending-card h1 {
  font-size: 1.55rem;
  margin-bottom: 0.85rem;
}

.pending-copy {
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.65;
  margin-bottom: 1rem;
}

.pending-email {
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.45);
  color: var(--accent-bright);
  font-size: 0.9rem;
  margin-bottom: 1.25rem;
}

.pending-steps {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin: 1.5rem 0;
  text-align: left;
}

.pending-step {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(148, 163, 184, 0.05);
}

.pending-step span {
  display: inline-flex;
  width: 1.35rem;
  height: 1.35rem;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: var(--accent-dim);
  color: var(--accent-bright);
  font-size: 0.75rem;
  font-weight: 800;
  flex-shrink: 0;
}

.pending-step p {
  color: var(--text-secondary);
  font-size: 0.85rem;
  line-height: 1.45;
  margin: 0;
}
</style>
