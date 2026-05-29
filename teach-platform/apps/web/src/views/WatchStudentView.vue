<template>
  <div class="page">
    <AppTopbar role="teacher" />
    <main class="container-wide watch-content stack-lg">
      <header class="section-title">
        <div>
          <RouterLink class="btn btn--ghost btn--sm" to="/teacher/lesson/group-python-a">{{ t("common.back") }}</RouterLink>
          <h1>Перегляд: Петро</h1>
          <p class="secondary">Реконструкція екрана учня: код, помилка, спроби, курсор.</p>
        </div>
        <span class="badge badge--warning">WebSocket mirror demo</span>
      </header>

      <section class="watch-mirror card">
        <div class="watch-mirror__steps">
          <span class="step-dot done"></span>
          <span class="step-dot active"></span>
          <span class="step-dot"></span>
          <span class="step-dot"></span>
          <span class="step-dot"></span>
        </div>
        <div class="watch-mirror__body">
          <div class="stack">
            <h2>Створення простого об'єкта</h2>
            <p class="secondary">Учень бачить пояснення про об'єкт як цифрову візитку.</p>
            <CodeBlock label="Приклад" code="const cat = {
  name: 'Барсік',
  age: 3,
  color: 'рудий'
};" />
            <div class="badge badge--success">Checkpoint пройдено</div>
          </div>
          <div class="stack">
            <div class="section-title">
              <h2>Код учня</h2>
              <span class="badge badge--error">SyntaxError</span>
            </div>
            <pre class="code-preview">const dog = {
  name: "Бєлка"
  age: 5
  breed: "Хаскі"
};</pre>
            <div class="output output--error">
              <strong>Пояснення:</strong>
              Після "Бєлка" пропущена кома. Кожне поле об'єкта, крім останнього, має закінчуватися комою.
            </div>
            <div class="stack">
              <span class="badge badge--error">Спроба 5: пропущена кома</span>
              <span class="badge badge--error">Спроба 4: пропущена кома</span>
              <span class="badge badge--warning">Спроба 3: undefined variable</span>
            </div>
          </div>
        </div>
        <div class="teacher-cursor">
          <div class="teacher-cursor__dot"></div>
          <span class="teacher-cursor__label">Інна</span>
        </div>
      </section>

      <section class="card">
        <div class="card__body quick-reply">
          <input class="input" placeholder="Написати швидку підказку Петру..." />
          <button class="btn btn--primary" type="button">Надіслати</button>
          <button class="btn btn--secondary" type="button">Шаблон: подивись на коми</button>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import AppTopbar from "@/components/AppTopbar.vue";
import CodeBlock from "@/components/CodeBlock.vue";
import { useI18n } from "@/composables/useI18n";

const { t } = useI18n();
</script>

<style scoped>
.watch-content {
  padding: 24px 0;
}

.watch-mirror {
  position: relative;
  overflow: hidden;
}

.watch-mirror__steps {
  display: flex;
  gap: 10px;
  justify-content: center;
  padding: 14px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.watch-mirror__body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 520px;
}

.watch-mirror__body > div {
  padding: 22px;
}

.watch-mirror__body > div:first-child {
  border-right: 1px solid var(--border);
}

.code-preview {
  margin: 0;
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--bg-code);
  color: #e2e8f0;
  overflow: auto;
}

.quick-reply {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 10px;
}

@media (max-width: 900px) {
  .watch-mirror__body,
  .quick-reply {
    grid-template-columns: 1fr;
  }

  .watch-mirror__body > div:first-child {
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
}
</style>

