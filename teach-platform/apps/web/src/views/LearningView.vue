<template>
  <div class="page learning-page">
    <AppTopbar role="student" />

    <main class="container-wide learning-layout">
      <section class="learning-content stack-lg">
        <nav class="learning-breadcrumb">
          <RouterLink to="/student/course/python">{{ t("common.back") }}</RouterLink>
          <span>/</span>
          <span>Python</span>
          <span>/</span>
          <strong>Створення об'єктів</strong>
        </nav>

        <div class="step-dots" aria-label="Step progress">
          <button v-for="index in 7" :key="index" class="step-dot" :class="{ active: index - 1 === appStore.currentStepIndex, done: index - 1 < appStore.currentStepIndex }"></button>
        </div>

        <section class="card">
          <div class="card__body stack-lg">
            <div class="section-title">
              <h1>Створення простого об'єкта</h1>
              <span class="badge badge--accent">Крок {{ appStore.currentStepIndex + 1 }} / 7</span>
            </div>

            <p class="secondary">
              Об'єкт — це одна річ з підписаними властивостями. На цьому кроці ми не додаємо методи,
              масиви або storage, щоб не змішувати нові концепти.
            </p>

            <div class="concept-load">
              <span>Навантаження:</span>
              <strong class="success">безпечно</strong>
              <span class="muted">нових 1, повторення 3, складних 0</span>
            </div>

            <CodeBlock
              label="Приклад для запуску"
              code="const cat = {
  name: 'Барсік',
  age: 3,
  color: 'рудий'
};

console.log(cat.name);
console.log(cat.age);"
            />

            <article class="checkpoint">
              <h2>Перевір себе</h2>
              <p>Що виведе <code>console.log(cat.color)</code>?</p>
              <div class="radio-list">
                <button
                  v-for="option in checkpointOptions"
                  :key="option"
                  type="button"
                  class="radio-option"
                  :class="{ 'radio-option--selected': checkpointAnswer === option }"
                  @click="checkpointAnswer = option"
                >
                  {{ option }}
                </button>
              </div>
              <p v-if="checkpointAnswer" :class="checkpointAnswer === 'рудий' ? 'success' : 'error'">
                {{ checkpointAnswer === "рудий" ? "Правильно: cat.color читає значення поля color." : "Спробуй ще: через крапку читаємо значення поля." }}
              </p>
            </article>
          </div>
        </section>

        <SkillGateCard />
      </section>

      <PracticePanel />
    </main>

    <footer class="learning-bottom">
      <button class="btn btn--ghost" type="button" @click="appStore.previousStep()">{{ t("learning.previous") }}</button>
      <div class="learning-bottom__progress">
        <ProgressBar :value="((appStore.currentStepIndex + 1) / 7) * 100" />
        <span>{{ appStore.currentStepIndex + 1 }} / 7</span>
      </div>
      <button class="btn btn--ghost" type="button" @click="helpOpen = true">
        <LifeBuoy :size="16" />
        {{ t("learning.needHelp") }}
      </button>
      <button class="btn btn--primary" type="button" @click="appStore.nextStep()">{{ t("learning.next") }}</button>
    </footer>

    <dialog ref="helpDialog" :open="helpOpen">
      <form class="help-dialog stack" @submit.prevent="sendHelp">
        <h2>{{ t("learning.needHelp") }}</h2>
        <p class="secondary">Код, спроби та поточний крок будуть додані до запиту.</p>
        <textarea v-model="helpMessage" class="textarea" placeholder="Що саме не зрозуміло?"></textarea>
        <div class="dialog-actions">
          <button class="btn btn--ghost" type="button" @click="helpOpen = false">Скасувати</button>
          <button class="btn btn--primary" type="submit">{{ t("learning.submit") }}</button>
        </div>
        <p v-if="appStore.helpSent" class="success">Запит надіслано вчителю.</p>
      </form>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { LifeBuoy } from "@lucide/vue";
import AppTopbar from "@/components/AppTopbar.vue";
import CodeBlock from "@/components/CodeBlock.vue";
import PracticePanel from "@/components/PracticePanel.vue";
import ProgressBar from "@/components/ProgressBar.vue";
import SkillGateCard from "@/components/SkillGateCard.vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const appStore = useAppStore();
const { t } = useI18n();
const checkpointOptions = ["cat", "color", "рудий", "помилка"];
const checkpointAnswer = ref("");
const helpOpen = ref(false);
const helpMessage = ref("");

function sendHelp() {
  appStore.requestHelp(helpMessage.value);
  helpOpen.value = false;
}
</script>

<style scoped>
.learning-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 430px;
  gap: 20px;
  padding: 24px 0 92px;
}

.learning-breadcrumb {
  display: flex;
  gap: 8px;
  color: var(--text-muted);
}

.learning-breadcrumb a,
.learning-breadcrumb strong {
  color: var(--text);
}

.step-dots {
  display: flex;
  gap: 8px;
}

.step-dot {
  width: 14px;
  height: 14px;
  border: 0;
  border-radius: 999px;
  background: var(--bg-tertiary);
}

.step-dot.done {
  background: var(--success);
}

.step-dot.active {
  background: var(--accent);
  box-shadow: 0 0 0 5px var(--accent-dim);
}

.concept-load {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--success-dim);
}

.checkpoint {
  display: grid;
  gap: 12px;
}

.learning-bottom {
  position: fixed;
  inset: auto 0 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 16px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--bg-primary) 92%, transparent);
  backdrop-filter: blur(12px);
}

.learning-bottom__progress {
  width: min(220px, 24vw);
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: center;
  color: var(--text-muted);
}

dialog {
  width: min(520px, calc(100% - 32px));
  border: 1px solid var(--border-hover);
  border-radius: var(--radius-lg);
  background: var(--bg-card-solid);
  color: var(--text);
  padding: 20px;
}

dialog::backdrop {
  background: rgba(0, 0, 0, 0.5);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 980px) {
  .learning-layout {
    grid-template-columns: 1fr;
  }

  .learning-bottom {
    flex-wrap: wrap;
  }
}
</style>
