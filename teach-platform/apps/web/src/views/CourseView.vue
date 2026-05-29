<template>
  <div class="page">
    <AppTopbar role="student" />
    <main class="container course-content stack-lg">
      <RouterLink class="btn btn--ghost" to="/student">{{ t("common.back") }}: {{ t("course.back") }}</RouterLink>

      <section class="card">
        <div class="card__body course-header">
          <div class="course-icon">{{ course.icon }}</div>
          <div class="stack">
            <h1>{{ course.title }}</h1>
            <p class="secondary">{{ course.completedParts }} з {{ course.totalParts }} частин завершено</p>
            <div class="course-progress">
              <ProgressBar :value="course.progressPercent" />
              <strong>{{ course.progressPercent }}%</strong>
            </div>
          </div>
        </div>
      </section>

      <section v-for="theme in course.themes" :key="theme.id" class="stack">
        <div class="section-title">
          <h2>{{ themeLabel(theme.status) }} {{ theme.title }}</h2>
          <span class="badge" :class="themeBadge(theme.status)">{{ theme.status }}</span>
        </div>

        <div class="stack">
          <component
            :is="part.status === 'in_progress' ? 'RouterLink' : 'div'"
            v-for="part in theme.parts"
            :key="part.id"
            :to="part.status === 'in_progress' ? '/student/learn/objects-create' : undefined"
            class="part-row card"
            :class="`part-row--${part.status}`"
          >
            <div class="card__body part-row__body">
              <div class="part-status">{{ partIcon(part.status) }}</div>
              <div>
                <h3>{{ part.title }}</h3>
                <p class="secondary">{{ part.subtitle }}</p>
              </div>
              <ProgressBar v-if="part.status === 'in_progress'" :value="part.progressPercent" class="part-progress" />
              <button v-if="part.status === 'locked'" class="btn btn--secondary btn--sm" type="button">
                <UnlockKeyhole :size="14" />
                {{ t("course.requestUnlock") }}
              </button>
            </div>
          </component>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { UnlockKeyhole } from "@lucide/vue";
import AppTopbar from "@/components/AppTopbar.vue";
import ProgressBar from "@/components/ProgressBar.vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";
import type { PartProgressStatus } from "@/types/domain";

const appStore = useAppStore();
const { t } = useI18n();
const course = appStore.pythonCourse;

function themeLabel(status: string) {
  if (status === "completed") return "Готово:";
  if (status === "current") return "Поточна:";
  return "Заблоковано:";
}

function themeBadge(status: string) {
  if (status === "completed") return "badge--success";
  if (status === "current") return "badge--accent";
  return "badge--muted";
}

function partIcon(status: PartProgressStatus) {
  if (status === "completed") return "✓";
  if (status === "in_progress") return "…";
  if (status === "needs_review") return "!";
  if (status === "unlocked") return "→";
  return "🔒";
}
</script>

<style scoped>
.course-content {
  padding: 28px 0;
}

.course-header {
  display: flex;
  gap: 20px;
  align-items: center;
}

.course-icon {
  width: 78px;
  height: 78px;
  border-radius: var(--radius-lg);
  background: var(--accent-dim);
  color: var(--accent-bright);
  display: grid;
  place-items: center;
  font-weight: 900;
}

.course-progress {
  display: grid;
  grid-template-columns: minmax(180px, 320px) auto;
  gap: 12px;
  align-items: center;
}

.part-row {
  color: inherit;
}

.part-row--locked {
  opacity: 0.58;
}

.part-row--in_progress {
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
}

.part-row__body {
  display: grid;
  grid-template-columns: 38px 1fr auto auto;
  gap: 14px;
  align-items: center;
}

.part-status {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: var(--bg-tertiary);
  color: var(--accent-bright);
  font-weight: 900;
}

.part-progress {
  width: 88px;
}

@media (max-width: 640px) {
  .course-header,
  .part-row__body {
    grid-template-columns: 1fr;
    display: grid;
  }
}
</style>
