<script setup lang="ts">
import { useAuthStore } from '@/stores/auth';
import { useCourseStore } from '@/stores/course';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { Users, Bell, BookOpen, Check, Clock } from '@lucide/vue';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const courseStore = useCourseStore();
const router = useRouter();

const navigateToLiveLesson = () => {
  router.push('/teacher/lesson/group-python-a');
};

const handleApproveUnlock = (partId: string) => {
  courseStore.teacherApproveUnlock(partId);
};
</script>

<template>
  <div class="container mt-xl">
    <!-- Welcome Section -->
    <div class="mb-lg">
      <h1 class="mb-sm">Панель Вчителя</h1>
      <p class="text-secondary text-lg">Вітаємо, {{ authStore.user?.name || 'Вчитель' }}. У вас 1 запит на перевірку.</p>
    </div>

    <!-- Stats Row -->
    <div class="grid-3 mb-xl">
      <BaseCard class="stat-card">
        <Users class="stat-icon text-accent mb-sm" :size="28" />
        <div class="stat-value">24</div>
        <div class="stat-label">Студентів онлайн</div>
      </BaseCard>
      
      <BaseCard class="stat-card">
        <Bell class="stat-icon text-warning mb-sm" :size="28" />
        <div class="stat-value">1</div>
        <div class="stat-label">Новий запит</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <BookOpen class="stat-icon text-success mb-sm" :size="28" />
        <div class="stat-value">3</div>
        <div class="stat-label">Активні групи</div>
      </BaseCard>
    </div>

    <div class="grid-layout">
      <!-- Left Column: Active Groups -->
      <div class="groups-col">
        <h2 class="mb-md">Активні Уроки</h2>
        
        <BaseCard interactive statusLine="accent" @click="navigateToLiveLesson">
          <div class="flex-between mb-sm">
            <h3 class="m-0">Група Python-А</h3>
            <span class="status-dot status-dot--active" title="Триває зараз"></span>
          </div>
          <p class="text-secondary mb-md">Тема: Створення об'єктів (12 студентів)</p>
          <BaseButton block @click.stop="navigateToLiveLesson">Приєднатися до уроку →</BaseButton>
        </BaseCard>

        <BaseCard class="mt-md" style="opacity: 0.6">
          <div class="flex-between mb-sm">
            <h3 class="m-0 text-muted">Група Web-Б</h3>
            <span class="text-xs text-muted">Почнеться о 16:00</span>
          </div>
          <p class="text-secondary mb-md text-sm">Тема: CSS Grid</p>
        </BaseCard>
      </div>

      <!-- Right Column: Notifications Feed -->
      <div class="notifications-col">
        <h2 class="mb-md">Сповіщення</h2>

        <!-- Mock a pending unlock request derived from the course store -->
        <div class="notification-feed flex-col gap-sm">
          
          <BaseCard v-if="courseStore.progress['p_2_2'] === 'pending_unlock'" glow>
            <div class="flex gap-md">
              <div class="avatar avatar-md mt-xs flex-shrink-0">МК</div>
              <div class="flex-1">
                <div class="flex-between">
                  <span class="font-bold">Маша К.</span>
                  <span class="text-xs text-muted">Щойно</span>
                </div>
                <p class="text-sm mt-xs mb-sm">Просить достроково розблокувати: <strong>Зміна властивостей</strong></p>
                <div class="flex gap-sm">
                  <BaseButton size="sm" variant="success" @click="handleApproveUnlock('p_2_2')">
                    <Check :size="14" /> Дозволити
                  </BaseButton>
                  <BaseButton size="sm" variant="ghost">Відхилити</BaseButton>
                </div>
              </div>
            </div>
          </BaseCard>
          
          <BaseCard v-else>
             <p class="text-sm text-secondary flex items-center gap-sm">
                <Check :size="16" class="text-success" />
                Усі запити оброблено.
             </p>
          </BaseCard>

          <!-- Standard Notification -->
          <BaseCard>
            <div class="flex gap-md">
              <div class="avatar avatar-md mt-xs flex-shrink-0" style="background: var(--bg-tertiary)">
                 <Clock :size="16" class="text-muted" />
              </div>
              <div>
                <div class="flex-between">
                  <span class="font-bold">Система</span>
                  <span class="text-xs text-muted">2 год тому</span>
                </div>
                <p class="text-sm text-secondary mt-xs">Звіт по AI аналітиці за тиждень сформовано.</p>
              </div>
            </div>
          </BaseCard>

        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  padding: 1.25rem;
  text-align: center;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--text-bright);
  line-height: 1;
  margin-bottom: 0.25rem;
}

.stat-label {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.grid-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.flex-shrink-0 {
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .grid-layout {
    grid-template-columns: 1fr;
  }
}
</style>
