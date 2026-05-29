<template>
  <section class="skill-gate-card">
    <div class="skill-gate-card__header">
      <KeyRound :size="22" />
      <div>
        <h3>{{ t("learning.skillGate") }}: Змінні, функції, об'єкти</h3>
        <p class="secondary">3 короткі перевірки перед наступним кроком проекту.</p>
      </div>
    </div>

    <div class="stack">
      <article v-for="task in appStore.skillGateTasks" :key="task.id" class="gate-task">
        <CodeBlock label="Мікро-перевірка" :code="task.code" />
        <h4>{{ task.question }}</h4>
        <div class="radio-list">
          <button
            v-for="option in task.options"
            :key="option"
            type="button"
            class="radio-option"
            :class="{ 'radio-option--selected': appStore.selectedGateAnswers[task.id] === option }"
            @click="appStore.answerGate(task.id, option)"
          >
            {{ option }}
          </button>
        </div>
        <p v-if="appStore.selectedGateAnswers[task.id]" class="gate-task__feedback" :class="feedbackClass(task.id)">
          {{ feedbackText(task.id, task.answer, task.explanation) }}
        </p>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { KeyRound } from "@lucide/vue";
import CodeBlock from "@/components/CodeBlock.vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const appStore = useAppStore();
const { t } = useI18n();

function feedbackClass(taskId: string) {
  const task = appStore.skillGateTasks.find((item) => item.id === taskId);
  return appStore.selectedGateAnswers[taskId] === task?.answer ? "success" : "error";
}

function feedbackText(taskId: string, answer: string, explanation: string) {
  return appStore.selectedGateAnswers[taskId] === answer
    ? `Правильно. ${explanation}`
    : `Спробуй ще раз. Правильна відповідь не ${appStore.selectedGateAnswers[taskId]}.`;
}
</script>

<style scoped>
.skill-gate-card {
  position: relative;
  padding: 20px;
  border: 1px solid var(--border-hover);
  border-radius: var(--radius-xl);
  background: var(--bg-card);
}

.skill-gate-card::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  border: 1px solid color-mix(in srgb, var(--accent) 48%, transparent);
}

.skill-gate-card__header {
  display: flex;
  gap: 12px;
  color: var(--accent-bright);
  margin-bottom: 18px;
}

.skill-gate-card__header h3 {
  margin-bottom: 4px;
  color: var(--text-bright);
}

.gate-task {
  display: grid;
  gap: 12px;
}

.gate-task__feedback {
  font-weight: 700;
}
</style>
