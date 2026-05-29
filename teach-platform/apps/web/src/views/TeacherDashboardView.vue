<template>
  <div class="page">
    <AppTopbar role="teacher" />
    <main class="container-wide dashboard-content stack-lg">
      <header class="section-title">
        <div>
          <h1>{{ t("teacher.dashboard") }}</h1>
          <p class="secondary">Фокус: хто потребує уваги, які навички слабкі, що робити далі.</p>
        </div>
        <RouterLink class="btn btn--primary" to="/teacher/lesson/group-python-a">
          <Play :size="16" />
          {{ t("teacher.startLesson") }}
        </RouterLink>
      </header>

      <section class="grid-4">
        <StatCard :icon="Users" value="24" label="учні" />
        <StatCard :icon="Circle" value="18" label="онлайн зараз" />
        <StatCard :icon="LifeBuoy" value="3" label="запити допомоги" />
        <StatCard :icon="CalendarDays" value="5" label="уроків цього тижня" />
      </section>

      <div class="dashboard-grid">
        <section class="stack-lg">
          <div>
            <div class="section-title">
              <h2>{{ t("teacher.groups") }}</h2>
            </div>
            <div class="grid-2">
              <article v-for="group in appStore.groups" :key="group.id" class="card card--accent">
                <div class="card__body stack">
                  <div class="section-title">
                    <h2>{{ group.name }}</h2>
                    <span class="badge badge--accent">{{ group.studentIds.length }} учнів</span>
                  </div>
                  <p class="secondary">Поточна тема: {{ group.currentTheme }}</p>
                  <p class="muted">Останній урок: {{ group.lastLessonLabel }}</p>
                  <RouterLink class="btn btn--primary" to="/teacher/lesson/group-python-a">{{ t("teacher.startLesson") }}</RouterLink>
                </div>
              </article>
            </div>
          </div>

          <section class="card">
            <div class="card__body stack">
              <div class="section-title">
                <h2>{{ t("teacher.skillMap") }} — Python A</h2>
              </div>
              <SkillHeatmap />
            </div>
          </section>
        </section>

        <aside class="card activity-panel">
          <div class="card__body stack">
            <h2>{{ t("teacher.activity") }}</h2>
            <div v-for="item in activity" :key="item" class="activity-item">{{ item }}</div>
            <RouterLink class="btn btn--secondary" to="/teacher/homework">Згенерувати ДЗ після уроку</RouterLink>
            <RouterLink class="btn btn--ghost" to="/teacher/analytics/ai">Переглянути AI якість</RouterLink>
          </div>
        </aside>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { CalendarDays, Circle, LifeBuoy, Play, Users } from "@lucide/vue";
import AppTopbar from "@/components/AppTopbar.vue";
import SkillHeatmap from "@/components/SkillHeatmap.vue";
import StatCard from "@/components/StatCard.vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const appStore = useAppStore();
const { t } = useI18n();

const activity = [
  "Петро попросив допомогу: об'єкти, кома",
  "Оля не пройшла Skill Gate: виклик функції",
  "Маша завершила розширене завдання",
  "AI чернетка ДЗ готова для перевірки",
  "Олег неактивний 6 хвилин"
];
</script>

<style scoped>
.dashboard-content {
  padding: 28px 0;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 20px;
  align-items: start;
}

.activity-panel {
  position: sticky;
  top: calc(var(--topbar-height) + 20px);
}

.activity-item {
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
  color: var(--text-secondary);
}

@media (max-width: 1080px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }

  .activity-panel {
    position: static;
  }
}
</style>
