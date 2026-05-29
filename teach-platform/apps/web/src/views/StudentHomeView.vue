<template>
  <div class="page">
    <AppTopbar role="student" />
    <main class="container stack-lg home-content">
      <header class="stack">
        <h1>{{ t("student.welcome") }}</h1>
        <p class="secondary">Продовжуй проектний шлях. Сьогодні головна ціль — об'єкти без перевантаження.</p>
      </header>

      <section class="grid-4">
        <StatCard :icon="Flame" value="3" label="уроки поспіль" />
        <StatCard :icon="Star" value="14" label="частин завершено" />
        <StatCard :icon="Clock3" value="4.5" label="год цього тижня" />
        <StatCard :icon="TrendingUp" value="72%" label="загальний прогрес" />
      </section>

      <section>
        <div class="section-title">
          <h2>{{ t("student.courses") }}</h2>
        </div>
        <div class="stack">
          <article v-for="course in appStore.courses" :key="course.id" class="card card--accent course-card">
            <div class="card__body course-card__body">
              <div class="course-icon">{{ course.icon }}</div>
              <div class="stack course-main">
                <div>
                  <h3>{{ course.title }}</h3>
                  <p class="secondary">Поточна тема: {{ course.currentTheme }}</p>
                </div>
                <div class="course-progress">
                  <ProgressBar :value="course.progressPercent" />
                  <strong>{{ course.progressPercent }}%</strong>
                </div>
                <p class="muted">{{ course.completedParts }} з {{ course.totalParts }} частин</p>
                <RouterLink class="btn btn--primary" :to="course.id === 'python' ? '/student/course/python' : '/student/learn/objects-create'">
                  <Play :size="16" />
                  {{ t("student.continue") }}
                </RouterLink>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section class="grid-2">
        <article class="card">
          <div class="card__body stack">
            <span class="badge badge--warning">{{ t("student.diagnostic") }}</span>
            <h2>Змінні, функції, об'єкти</h2>
            <p class="secondary">5 коротких питань перед наступним уроком. Це не контрольна, а карта для вчителя.</p>
            <RouterLink class="btn btn--secondary" to="/student/learn/objects-create">Пройти 5 хв</RouterLink>
          </div>
        </article>
        <article class="card">
          <div class="card__body stack">
            <span class="badge badge--accent">{{ t("student.homework") }}</span>
            <h2>Об'єкти після уроку</h2>
            <p class="secondary">5 групових задач і коротка індивідуальна практика для впевненості.</p>
            <RouterLink class="btn btn--secondary" to="/teacher/homework">Переглянути приклад</RouterLink>
          </div>
        </article>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { Clock3, Flame, Play, Star, TrendingUp } from "@lucide/vue";
import AppTopbar from "@/components/AppTopbar.vue";
import ProgressBar from "@/components/ProgressBar.vue";
import StatCard from "@/components/StatCard.vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const appStore = useAppStore();
const { t } = useI18n();
</script>

<style scoped>
.home-content {
  padding: 28px 0;
}

.course-card__body {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.course-icon {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-md);
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  background: var(--accent-dim);
  color: var(--accent-bright);
  font-weight: 900;
}

.course-main {
  flex: 1;
}

.course-progress {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  align-items: center;
}

@media (max-width: 640px) {
  .course-card__body {
    flex-direction: column;
  }
}
</style>
