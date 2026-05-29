<template>
  <div class="page">
    <AppTopbar role="teacher" />
    <main class="container-wide lesson-content stack-lg">
      <header class="lesson-header card">
        <div class="card__body lesson-header__body">
          <RouterLink class="btn btn--ghost" to="/teacher">{{ t("common.back") }}</RouterLink>
          <div>
            <h1>Python — Група А</h1>
            <p class="secondary">Тема: Об'єкти. Карти відсортовані за потребою вчителя.</p>
          </div>
          <div class="lesson-live">
            <span></span>
            {{ t("lesson.live") }} · 00:47:32
          </div>
          <button class="btn btn--warning" type="button" @click="repairOpen = true">
            <Zap :size="16" />
            {{ t("lesson.repairRound") }}
          </button>
        </div>
      </header>

      <section class="grid-4">
        <StatCard :icon="Activity" value="5" label="активних" />
        <StatCard :icon="AlertTriangle" value="2" label="застрягли" />
        <StatCard :icon="CircleOff" value="1" label="неактивний" />
        <StatCard :icon="LifeBuoy" value="1" label="запит допомоги" />
      </section>

      <div class="lesson-grid">
        <section class="students-grid">
          <article v-for="runtime in sortedRuntime" :key="runtime.userId" class="card student-card" :class="studentClass(runtime.state)">
            <div class="card__body stack">
              <div class="student-card__header">
                <div class="student-card__identity">
                  <div class="avatar">{{ student(runtime.userId).initials }}</div>
                  <strong>{{ student(runtime.userId).name }}</strong>
                </div>
                <StateBadge :state="runtime.state" />
              </div>
              <p class="secondary">{{ runtime.currentPart }} · {{ runtime.currentStep }}</p>
              <p class="muted">⏱ {{ runtime.timeOnStepMinutes }} хв · {{ runtime.attempts }} спроб</p>
              <p v-if="runtime.lastError" class="error-box">{{ runtime.lastError }}</p>
              <pre v-if="runtime.codeSnapshot" class="code-preview">{{ runtime.codeSnapshot }}</pre>
              <div class="student-card__actions">
                <button class="btn btn--secondary btn--sm" type="button">Відповісти</button>
                <RouterLink class="btn btn--ghost btn--sm" to="/teacher/watch/petro">Переглянути</RouterLink>
              </div>
            </div>
          </article>
        </section>

        <aside class="card help-panel">
          <div class="card__body stack">
            <h2>{{ t("lesson.helpRequests") }}</h2>
            <article v-for="request in appStore.helpRequests" :key="request.id" class="stack help-request">
              <strong>{{ student(request.studentId).name }} · {{ request.stepTitle }}</strong>
              <p class="secondary">{{ request.message }}</p>
              <pre class="code-preview">{{ request.codeSnapshot }}</pre>
              <textarea class="textarea" placeholder="Написати відповідь..."></textarea>
              <button class="btn btn--primary" type="button">Відправити відповідь</button>
            </article>
            <section class="stack">
              <h3>Часті помилки зараз</h3>
              <span class="badge badge--error">3 · пропущена кома</span>
              <span class="badge badge--warning">2 · undefined variable</span>
              <span class="badge badge--warning">1 · функція не викликана</span>
            </section>
          </div>
        </aside>
      </div>
    </main>

    <dialog :open="repairOpen">
      <form class="stack" @submit.prevent="repairOpen = false">
        <h2>{{ t("lesson.repairRound") }}</h2>
        <p class="secondary">Запустити 5 мікро-задач для всієї групи, потім повернутися до проекту.</p>
        <select class="select">
          <option>Синтаксис об'єкта: коми</option>
          <option>Виклик функцій</option>
          <option>Undefined змінна</option>
        </select>
        <div class="dialog-actions">
          <button class="btn btn--ghost" type="button" @click="repairOpen = false">Скасувати</button>
          <button class="btn btn--warning" type="submit">Запустити</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Activity, AlertTriangle, CircleOff, LifeBuoy, Zap } from "@lucide/vue";
import AppTopbar from "@/components/AppTopbar.vue";
import StateBadge from "@/components/StateBadge.vue";
import StatCard from "@/components/StatCard.vue";
import { useI18n } from "@/composables/useI18n";
import { users } from "@/data/mockData";
import { useAppStore } from "@/stores/app";
import type { StudentState } from "@/types/domain";

const appStore = useAppStore();
const { t } = useI18n();
const repairOpen = ref(false);

const priority: Record<StudentState, number> = {
  blocked: 0,
  stuck: 1,
  silent_idle: 2,
  fragile_success: 3,
  exploring: 4,
  fast: 5,
  done_but_shallow: 6
};

const sortedRuntime = computed(() =>
  [...appStore.liveStudents].sort((left, right) => priority[left.state] - priority[right.state])
);

function student(userId: string) {
  return users.find((user) => user.id === userId) ?? users[0];
}

function studentClass(state: StudentState) {
  if (state === "blocked") return "student-card--blocked";
  if (state === "stuck") return "student-card--stuck";
  if (state === "silent_idle") return "student-card--idle";
  return "";
}
</script>

<style scoped>
.lesson-content {
  padding: 24px 0;
}

.lesson-header__body {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 16px;
  align-items: center;
}

.lesson-live {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--success);
  font-weight: 800;
}

.lesson-live span {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--success);
}

.lesson-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 20px;
  align-items: start;
}

.students-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.student-card--blocked {
  border-color: color-mix(in srgb, var(--error) 55%, transparent);
}

.student-card--stuck {
  border-color: color-mix(in srgb, var(--warning) 48%, transparent);
}

.student-card--idle {
  opacity: 0.66;
}

.student-card__header,
.student-card__identity,
.student-card__actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.student-card__header {
  justify-content: space-between;
}

.error-box {
  padding: 10px;
  border-radius: var(--radius-sm);
  color: var(--error);
  background: var(--error-dim);
}

.code-preview {
  margin: 0;
  padding: 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-code);
  color: #e2e8f0;
  overflow: auto;
  font-size: 0.8rem;
}

.help-panel {
  position: sticky;
  top: calc(var(--topbar-height) + 20px);
}

.help-request {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

dialog {
  width: min(520px, calc(100% - 32px));
  border: 1px solid var(--border-hover);
  border-radius: var(--radius-lg);
  background: var(--bg-card-solid);
  color: var(--text);
  padding: 20px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 1080px) {
  .lesson-header__body,
  .lesson-grid,
  .students-grid {
    grid-template-columns: 1fr;
  }

  .help-panel {
    position: static;
  }
}
</style>
