<script setup lang="ts">
import { onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useCourseStore } from '@/stores/course';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import ProgressBar from '@/components/ui/ProgressBar.vue';
import { Flame, Star, Clock, TrendingUp } from '@lucide/vue';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const courseStore = useCourseStore();
const router = useRouter();

onMounted(async () => {
  await courseStore.fetchStudentProgress();
});

const handleCourseAction = (courseId: string) => {
  router.push(`/student/course/${courseId}`);
};
</script>

<template>
  <div class="container mt-xl">
    <!-- Welcome Section -->
    <div class="mb-lg">
      <h1 class="mb-sm">Привіт, {{ authStore.user?.name.split(' ')[0] || 'Студент' }}! 👋</h1>
      <p class="text-secondary text-lg">Продовжуй навчання — ти на правильному шляху.</p>
    </div>

    <!-- Stats Row -->
    <div v-if="courseStore.studentProgress" class="grid-4 mb-xl">
      <BaseCard class="stat-card">
        <Flame class="stat-icon text-warning mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.streak }}</div>
        <div class="stat-label">дні поспіль</div>
      </BaseCard>
      
      <BaseCard class="stat-card">
        <Star class="stat-icon text-accent mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.completedParts }}</div>
        <div class="stat-label">частин пройдено</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <Clock class="stat-icon text-info mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.timeSpent }}</div>
        <div class="stat-label">год цього тижня</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <TrendingUp class="stat-icon text-success mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.overallProgress }}%</div>
        <div class="stat-label">загальний прогрес</div>
      </BaseCard>
    </div>

    <!-- Main Content: Course Cards -->
    <h2 class="mb-md">Мої курси</h2>
    <div v-if="courseStore.studentProgress?.courses && courseStore.studentProgress.courses.length > 0" class="grid-2">
      <BaseCard 
        v-for="course in courseStore.studentProgress.courses" 
        :key="course.id"
        interactive 
        :statusLine="course.progress > 0 ? 'accent' : undefined" 
        @click="handleCourseAction(course.id)"
      >
        <div class="flex-between mb-md">
          <div class="flex items-center gap-sm">
            <span class="text-xl">{{ course.icon }}</span>
            <h3 class="m-0">{{ course.title }}</h3>
          </div>
          <span class="text-xs text-muted">{{ course.lastActive }}</span>
        </div>
        
        <p class="text-secondary mb-md">Поточна: {{ course.currentTheme }}</p>
        
        <div class="mb-lg">
          <div class="flex-between mb-xs">
            <span class="text-xs text-muted">Прогрес курсу</span>
            <span class="text-xs text-accent font-bold">{{ course.progress }}%</span>
          </div>
          <ProgressBar :progress="course.progress" size="sm" />
        </div>

        <BaseButton 
          block 
          :variant="course.progress > 0 ? 'primary' : 'secondary'"
          @click.stop="handleCourseAction(course.id)"
        >
          {{ course.progress > 0 ? 'Продовжити →' : 'Почати курс' }}
        </BaseButton>
      </BaseCard>
    </div>
    <div v-else class="text-secondary text-center p-xl">
      Не знайдено доступних курсів.
    </div>

    <!-- Quick Diagnostics Action -->
    <div class="mt-xl mb-xl">
      <h2 class="mb-md">⚡ Швидкі дії</h2>
      <BaseCard class="diagnostic-card animate-pulse-border">
        <div class="flex-between items-center flex-wrap gap-md">
          <div>
            <h3 class="m-0 text-bright">🧪 Доступна діагностика: Python — Змінні та функції</h3>
            <p class="text-secondary text-sm mb-0 mt-xs">Перевірте свої залишкові знання за 5 хвилин та отримайте додаткові очки навичок!</p>
          </div>
          <BaseButton variant="primary" size="sm" @click="handleCourseAction('c_python')">
            Пройти (5 хв)
          </BaseButton>
        </div>
      </BaseCard>
    </div>

    <!-- Recent Achievements -->
    <div class="mt-xl pb-xl">
      <h2 class="mb-md">🏆 Досягнення</h2>
      <div class="flex gap-md flex-wrap">
        <div class="badge-card card flex-center gap-xs">
          <span class="text-xl">🚀</span>
          <div>
            <div class="font-bold text-sm">Швидкий старт</div>
            <div class="text-xs text-muted">Завершено 1-й крок</div>
          </div>
        </div>
        <div class="badge-card card flex-center gap-xs">
          <span class="text-xl">💎</span>
          <div>
            <div class="font-bold text-sm">Перший об'єкт</div>
            <div class="text-xs text-muted">Створено JS об'єкт</div>
          </div>
        </div>
        <div class="badge-card card flex-center gap-xs">
          <span class="text-xl">🔥</span>
          <div>
            <div class="font-bold text-sm">Ніколи не здаюсь</div>
            <div class="text-xs text-muted">5 спроб до перемоги</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
.stat-card {
  padding: 1.25rem;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), #c084fc);
  opacity: 0.6;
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

.diagnostic-card {
  padding: 1.5rem;
  position: relative;
  overflow: hidden;
}

.animate-pulse-border {
  animation: pulse-border 2s infinite alternate;
}

@keyframes pulse-border {
  0% {
    box-shadow: 0 0 5px rgba(99, 102, 241, 0.2);
    border-color: var(--border);
  }
  100% {
    box-shadow: 0 0 15px rgba(99, 102, 241, 0.5);
    border-color: var(--accent);
  }
}

.badge-card {
  padding: 0.75rem 1.25rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  transition: all var(--transition);
}

.badge-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}

</style>
