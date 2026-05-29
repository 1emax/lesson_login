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
  if (!courseStore.courseData) {
    await courseStore.fetchCourse('c_python');
  }
});

const navigateToCourse = () => {
  router.push('/student/course/python');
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
    <div class="grid-4 mb-xl">
      <BaseCard class="stat-card">
        <Flame class="stat-icon text-warning mb-sm" :size="28" />
        <div class="stat-value">3</div>
        <div class="stat-label">дні поспіль</div>
      </BaseCard>
      
      <BaseCard class="stat-card">
        <Star class="stat-icon text-accent mb-sm" :size="28" />
        <div class="stat-value">14</div>
        <div class="stat-label">частин пройдено</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <Clock class="stat-icon text-info mb-sm" :size="28" />
        <div class="stat-value">4.5</div>
        <div class="stat-label">год цього тижня</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <TrendingUp class="stat-icon text-success mb-sm" :size="28" />
        <div class="stat-value">72%</div>
        <div class="stat-label">загальний прогрес</div>
      </BaseCard>
    </div>

    <!-- Main Content: Course Cards -->
    <h2 class="mb-md">Мої курсу</h2>
    <div class="grid-2">
      <!-- Active Course -->
      <BaseCard v-if="courseStore.courseData" interactive statusLine="accent" @click="navigateToCourse">
        <div class="flex-between mb-md">
          <div class="flex items-center gap-sm">
            <span class="text-xl">{{ courseStore.courseData.icon }}</span>
            <h3 class="m-0">{{ courseStore.courseData.title }}</h3>
          </div>
          <span class="text-xs text-muted">2 години тому</span>
        </div>
        
        <p class="text-secondary mb-md">Поточна: Тема 2 — Об'єкти</p>
        
        <div class="mb-lg">
          <div class="flex-between mb-xs">
            <span class="text-xs text-muted">Прогрес курсу</span>
            <span class="text-xs text-accent font-bold">72%</span>
          </div>
          <ProgressBar :progress="72" size="sm" />
        </div>

        <BaseButton block @click.stop="navigateToCourse">Продовжити →</BaseButton>
      </BaseCard>

      <!-- New Course Idea -->
      <BaseCard interactive>
        <div class="flex-between mb-md">
          <div class="flex items-center gap-sm">
            <span class="text-xl">🌐</span>
            <h3 class="m-0">Web Front-end</h3>
          </div>
          <span class="text-xs text-muted">Новий</span>
        </div>
        
        <p class="text-secondary mb-md">Основи HTML, CSS та створення перших сайтів.</p>
        
        <div class="mb-lg">
          <div class="flex-between mb-xs">
            <span class="text-xs text-muted">Прогрес курсу</span>
            <span class="text-xs font-bold">0%</span>
          </div>
          <ProgressBar :progress="0" size="sm" />
        </div>

        <BaseButton block variant="secondary">Почати курс</BaseButton>
      </BaseCard>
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
</style>
