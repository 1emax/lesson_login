<template>
  <aside class="practice-panel card">
    <div class="card__body stack">
      <div class="section-title">
        <h2>Практика: dog</h2>
        <span class="badge badge--accent">Layer B</span>
      </div>

      <p class="secondary">
        Створи об'єкт <code>dog</code> з полями <code>name</code>, <code>age</code>, <code>breed</code>.
        Потім виведи <code>dog.name</code>.
      </p>

      <div class="code-editor">
        <textarea v-model="code" spellcheck="false" aria-label="Student code"></textarea>
      </div>

      <div class="practice-panel__actions">
        <button class="btn btn--success" type="button" @click="appStore.runPractice(code)">
          <Play :size="16" />
          {{ t("learning.run") }}
        </button>
        <button class="btn btn--primary" type="button" @click="appStore.runPractice(code)">
          <Check :size="16" />
          {{ t("learning.submit") }}
        </button>
      </div>

      <div v-if="appStore.lastPracticeResult" class="output" :class="outputClass">
        <strong>{{ appStore.lastPracticeResult.ok ? "OK" : appStore.lastPracticeResult.output || "Потрібна правка" }}</strong>
        <p>{{ appStore.lastPracticeResult.friendlyMessage }}</p>
      </div>
      <div v-else class="output muted">Натисни «Запустити», щоб побачити результат.</div>

      <button class="btn btn--ghost" type="button" @click="appStore.revealHint()">
        <Lightbulb :size="16" />
        {{ t("learning.hint") }} {{ appStore.hintsRevealed }}/3
      </button>

      <div v-if="appStore.hintsRevealed" class="hint-box">
        <strong>Підказка {{ appStore.hintsRevealed }}:</strong>
        <span>{{ currentHint }}</span>
      </div>

      <p class="muted">Спроби: {{ appStore.attempts }}</p>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Check, Lightbulb, Play } from "@lucide/vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const appStore = useAppStore();
const { t } = useI18n();

const code = ref(`// Створіть об'єкт dog з полями:
// name, age, breed

const dog = {
  name: "Бєлка"
  age: 5
  breed: "Хаскі"
};

console.log(dog.name);`);

const hints = [
  "Кожне поле в об'єкті відділяється комою.",
  "Після name: \"Бєлка\" має бути кома, бо далі йде age.",
  "Форма така: const dog = { name: \"Бєлка\", age: 5, breed: \"Хаскі\" };"
];

const currentHint = computed(() => hints[Math.max(0, appStore.hintsRevealed - 1)]);
const outputClass = computed(() => (appStore.lastPracticeResult?.ok ? "output--success" : "output--error"));
</script>

<style scoped>
.practice-panel {
  position: sticky;
  top: calc(var(--topbar-height) + 18px);
}

.practice-panel__actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.hint-box {
  display: grid;
  gap: 4px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--warning-dim);
  color: var(--warning);
}

code {
  color: var(--accent-bright);
}

@media (max-width: 980px) {
  .practice-panel {
    position: static;
  }
}
</style>
