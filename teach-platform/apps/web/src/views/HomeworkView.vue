<template>
  <div class="page">
    <AppTopbar role="teacher" />
    <main class="container-wide homework-content stack-lg">
      <header class="section-title">
        <div>
          <RouterLink class="btn btn--ghost btn--sm" to="/teacher">{{ t("common.back") }}</RouterLink>
          <h1>{{ t("homework.title") }}</h1>
          <p class="secondary">Чернетка після уроку: групова практика + індивідуальний ремонт слабких навичок.</p>
        </div>
        <button class="btn btn--primary" type="button">Опублікувати</button>
      </header>

      <div class="homework-grid">
        <aside class="card homework-context">
          <div class="card__body stack">
            <h2>Дані уроку</h2>
            <ContextRow label="Тема" value="Об'єкти" />
            <ContextRow label="Пройшли" value="створення, читання і зміна полів" />
            <ContextRow label="Не дійшли" value="методи, масив об'єктів" />
            <ContextRow label="Прохідність" value="65%" />

            <section class="stack">
              <h3>Типові помилки</h3>
              <span class="badge badge--error">3 учні: пропущена кома</span>
              <span class="badge badge--warning">2 учні: undefined variable</span>
              <span class="badge badge--warning">1 учень: функція не викликана</span>
            </section>

            <section class="stack">
              <h3>Prompt</h3>
              <span class="badge badge--accent">P-07 v2 · Gemini Flash</span>
              <p class="muted">Кожна генерація має зберігати prompt version і generation log.</p>
            </section>
          </div>
        </aside>

        <section class="stack-lg">
          <article class="card">
            <div class="card__body stack">
              <div class="section-title">
                <div>
                  <h2>Групове завдання</h2>
                  <p class="secondary">5 задач · 15-20 хв · повторення без нових тем</p>
                </div>
                <button class="btn btn--secondary" type="button">Перегенерувати</button>
              </div>

              <HomeworkTask
                v-for="task in groupTasks"
                :key="task.order"
                :order="task.order"
                :title="task.title"
                :layer="task.layer"
                :body="task.body"
                :code="task.code"
                :answer="task.answer"
              />
            </div>
          </article>

          <article class="card">
            <div class="card__body stack">
              <div class="section-title">
                <div>
                  <h2>Індивідуальна практика</h2>
                  <p class="secondary">Формулювання позитивне: додаткова практика для впевненості.</p>
                </div>
              </div>

              <div v-for="student in repairStudents" :key="student.name" class="repair-row">
                <div>
                  <strong>{{ student.name }}</strong>
                  <p class="muted">{{ student.reason }}</p>
                </div>
                <span class="badge badge--warning">{{ student.concept }}</span>
                <button class="btn btn--secondary btn--sm" type="button">Згенерувати</button>
              </div>
            </div>
          </article>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { defineComponent, h } from "vue";
import AppTopbar from "@/components/AppTopbar.vue";
import CodeBlock from "@/components/CodeBlock.vue";
import { useI18n } from "@/composables/useI18n";

const { t } = useI18n();

const groupTasks = [
  {
    order: 1,
    title: "Передбач значення",
    layer: "Layer A",
    body: "Що виведе цей код?",
    code: "const user = {\n  name: 'Діма',\n  city: 'Київ'\n};\nconsole.log(user.city);",
    answer: "Київ"
  },
  {
    order: 2,
    title: "Знайди помилку",
    layer: "Layer A",
    body: "У коді одна синтаксична помилка. Знайди її.",
    code: "const cat = {\n  name: 'Мурка'\n  age: 4\n};",
    answer: "Потрібна кома після 'Мурка'."
  },
  {
    order: 3,
    title: "Додай поле",
    layer: "Layer B",
    body: "Додай поле hobby до об'єкта student.",
    code: "const student = {\n  name: 'Сашко',\n  age: 14\n};",
    answer: "hobby: 'футбол'"
  },
  {
    order: 4,
    title: "Створи самостійно",
    layer: "Layer C",
    body: "Створи object phone з brand, model, price. Виведи model.",
    code: "",
    answer: "const phone = { brand: 'Samsung', model: 'A54', price: 12000 };"
  },
  {
    order: 5,
    title: "Поясни своїми словами",
    layer: "Explain",
    body: "Навіщо в об'єкті коми між полями?",
    code: "",
    answer: "Кома відділяє поля, щоб браузер розумів межі кожної пари key:value."
  }
];

const repairStudents = [
  { name: "Петро", concept: "синтаксис об'єкта", reason: "5 спроб, повторна помилка з комою" },
  { name: "Оля", concept: "виклик функцій", reason: "Skill Gate 1/4, плутає define/call" },
  { name: "Олег", concept: "undefined змінна", reason: "не завершив крок і був неактивний" }
];

const ContextRow = defineComponent({
  props: {
    label: { type: String, required: true },
    value: { type: String, required: true }
  },
  setup(props) {
    return () =>
      h("div", { class: "context-row" }, [
        h("span", { class: "muted" }, props.label),
        h("strong", props.value)
      ]);
  }
});

const HomeworkTask = defineComponent({
  props: {
    order: { type: Number, required: true },
    title: { type: String, required: true },
    layer: { type: String, required: true },
    body: { type: String, required: true },
    code: { type: String, required: true },
    answer: { type: String, required: true }
  },
  setup(props) {
    return () =>
      h("article", { class: "homework-task" }, [
        h("div", { class: "homework-task__head" }, [
          h("span", { class: "homework-task__number" }, String(props.order)),
          h("div", [h("h3", props.title), h("span", { class: "badge badge--accent" }, props.layer)])
        ]),
        h("p", { class: "secondary" }, props.body),
        props.code ? h(CodeBlock, { label: "Завдання", code: props.code }) : null,
        h("details", { class: "answer" }, [h("summary", "Очікувана відповідь"), h("p", props.answer)])
      ]);
  }
});
</script>

<style scoped>
.homework-content {
  padding: 24px 0 48px;
}

.homework-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.homework-context {
  position: sticky;
  top: calc(var(--topbar-height) + 20px);
}

.context-row,
.repair-row {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
}

.repair-row {
  grid-template-columns: 1fr auto auto;
  align-items: center;
  padding: 14px 0;
}

.homework-task {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-primary) 38%, transparent);
}

.homework-task__head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.homework-task__number {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: var(--accent-dim);
  color: var(--accent-bright);
  font-weight: 900;
}

.answer {
  color: var(--success);
}

@media (max-width: 980px) {
  .homework-grid,
  .repair-row {
    grid-template-columns: 1fr;
  }

  .homework-context {
    position: static;
  }
}
</style>

