<script setup lang="ts">
import BaseButton from '@/components/ui/BaseButton.vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Edit3, Trash2, RefreshCw } from '@lucide/vue';

import { ref } from 'vue';
import { api } from '@/api';

const router = useRouter();

const generatedTask = ref<any>(null);
const isGenerating = ref(false);

const isPublishing = ref(false);
const message = ref('');

const generateIndividualTask = async () => {
  isGenerating.value = true;
  try {
    const res = await api.post('/prompts/generate-homework', {
      weakConcepts: ['синтаксис об\'єкта'],
      currentTopic: 'Створення об\'єктів'
    });
    generatedTask.value = res.data;
  } catch (error) {
    console.error('Failed to generate task', error);
  } finally {
    isGenerating.value = false;
  }
};

const publishHomework = async () => {
  isPublishing.value = true;
  message.value = '';
  try {
    const tasks = [
      {
        id: '1',
        title: 'Передбач значення',
        type: 'predict_output',
        code: `const user = {\n  name: "Діма",\n  age: 15,\n  city: "Київ"\n};\nconsole.log(user.city);`,
        answer: 'Київ'
      },
      {
        id: '2',
        title: 'Знайди помилку',
        type: 'fix_bug',
        code: `const cat = {\n  name: "Мурка"\n  age: 4\n};`,
        answer: 'Пропущена кома'
      }
    ];

    if (generatedTask.value) {
      tasks.push({
        id: '3',
        title: 'Індивідуальне: Петро',
        type: 'individual_practice',
        code: generatedTask.value.starterCode,
        answer: generatedTask.value.taskDescription
      });
    }

    await api.post('/homework', {
      title: "Домашнє завдання: Об'єкти",
      courseId: "c_python",
      deadline: "2025-05-30T18:00:00.000Z",
      tasksJson: JSON.stringify(tasks)
    });

    message.value = 'Домашнє завдання опубліковано успішно! 📤';
    setTimeout(() => message.value = '', 4000);
  } catch (error) {
    console.error('Failed to publish homework', error);
  } finally {
    isPublishing.value = false;
  }
};
</script>

<template>
  <div class="container-wide mt-xl pb-xl" style="padding-bottom: 80px;">
    <div class="mb-sm flex items-center gap-md">
      <BaseButton variant="ghost" size="sm" @click="router.push('/teacher')">
        <ArrowLeft :size="16" /> Назад
      </BaseButton>
    </div>
    
    <h1 class="mb-sm">📝 Генерація домашнього завдання</h1>
    <p class="text-secondary mb-xl">Урок: Python — Група А — 28 травня 2025</p>

    <!-- Success Message Alert -->
    <div v-if="message" class="banner banner-success mb-lg animate-slideDown" style="background: var(--success-dim); border: 1px solid var(--success); color: var(--success); padding: 0.75rem 1rem; border-radius: var(--radius-sm); font-size: 0.9rem; margin-bottom: 1.5rem;">
      <span>{{ message }}</span>
    </div>

    <div class="hw-layout">

      <!-- LEFT: Lesson context -->
      <div class="lesson-context">
        <h3 class="mb-md">📋 Дані уроку</h3>

        <div class="context-item">
          <span class="context-label">Тема:</span>
          <span class="context-value">Об'єкти</span>
        </div>
        <div class="context-item">
          <span class="context-label">Пройшли:</span>
          <span class="context-value">створення об'єкта, читання полів, зміна полів</span>
        </div>
        <div class="context-item">
          <span class="context-label">Не дійшли:</span>
          <span class="context-value">методи, масив об'єктів</span>
        </div>
        <div class="context-item">
          <span class="context-label">Тривалість:</span>
          <span class="context-value">90 хвилин</span>
        </div>
        <div class="context-item">
          <span class="context-label">Учнів:</span>
          <span class="context-value">8 (всі присутні)</span>
        </div>
        <div class="context-item">
          <span class="context-label">Прохідність:</span>
          <span class="context-value">65%</span>
        </div>

        <div class="mt-md">
          <h4 class="text-sm font-semibold text-muted mb-sm">📊 Типові помилки</h4>
          <div class="flex-col gap-xs">
            <div class="badge badge-error text-xs">3 учні: пропущена кома</div>
            <div class="badge badge-error text-xs">2 учні: undefined variable</div>
            <div class="badge badge-warning text-xs">1 учень: функція не викликана</div>
          </div>
        </div>

        <div class="struggling-list mt-md">
          <h4 class="text-sm font-semibold text-muted mb-sm">⚠️ Потребують уваги</h4>
          <div class="struggling-item">
            <div class="avatar avatar-sm flex-shrink-0" style="background:linear-gradient(135deg,#f87171,#ef4444);">ПК</div>
            <span class="text-sm">Петро</span>
            <span class="struggling-concept">синтаксис об'єкта</span>
          </div>
          <div class="struggling-item">
            <div class="avatar avatar-sm flex-shrink-0" style="background:linear-gradient(135deg,#fbbf24,#f59e0b);">ОС</div>
            <span class="text-sm">Оля</span>
            <span class="struggling-concept">виклик функцій</span>
          </div>
          <div class="struggling-item">
            <div class="avatar avatar-sm flex-shrink-0" style="background:linear-gradient(135deg,#64748b,#475569);">ОП</div>
            <span class="text-sm">Олег</span>
            <span class="struggling-concept">undefined змінна</span>
          </div>
        </div>

        <div class="mt-lg">
          <h4 class="text-sm font-semibold text-muted mb-sm">🤖 Prompt / Модель</h4>
          <div class="prompt-selector">
            <span>P-07</span>
            <select class="prompt-select">
              <option>v2 — Gemini 2.5 Flash</option>
              <option>v1 — Gemini 2.0 Flash</option>
              <option>v2 — Gemini 2.5 Pro</option>
            </select>
          </div>
          <a href="#" class="text-xs text-accent mt-sm block">Редагувати prompt →</a>
        </div>
      </div>

      <!-- RIGHT: Homework tasks -->
      <div>

        <!-- GROUP HOMEWORK -->
        <div class="hw-section">
          <div class="hw-section-header">
            <div>
              <h2 class="text-xl">📋 Групове завдання</h2>
              <p class="text-sm text-muted">Для всіх учнів • ~15 хвилин</p>
            </div>
            <div class="flex gap-sm">
              <BaseButton variant="secondary" size="sm"><RefreshCw :size="14" /> Перегенерувати все</BaseButton>
              <BaseButton variant="ghost" size="sm">+ Додати завдання</BaseButton>
            </div>
          </div>

          <!-- Task 1 -->
          <div class="hw-task">
            <div class="hw-task-header">
              <div class="flex items-start">
                <span class="hw-task-number">1</span>
                <div class="hw-task-title">
                  <h4 class="mb-xs">Передбач значення</h4>
                  <div class="task-meta flex gap-sm text-xs">
                    <span class="badge badge-accent text-xs">Layer A</span>
                    <span class="badge text-xs" style="border: 1px solid var(--border)">predict_output</span>
                    <span class="text-muted">~2 хв</span>
                  </div>
                </div>
              </div>
              <div class="hw-task-actions flex gap-xs">
                <button class="btn-icon btn-ghost"><Edit3 :size="14"/></button>
                <button class="btn-icon btn-ghost"><RefreshCw :size="14"/></button>
                <button class="btn-icon btn-ghost"><Trash2 :size="14"/></button>
              </div>
            </div>
            <div class="hw-task-content text-sm text-secondary">
              <p>Що виведе цей код?</p>
              <div class="code-block p-sm bg-primary rounded-sm mt-sm font-mono text-xs text-bright">
const user = {
  name: "Діма",
  age: 15,
  city: "Київ"
};
console.log(user.city);
              </div>
            </div>
            <details class="hw-task-answer mt-sm p-sm bg-success-dim rounded-sm">
              <summary class="text-success text-sm font-bold cursor-pointer">📝 Очікувана відповідь</summary>
              <p class="text-xs text-secondary mt-xs">Виведе "Київ" — бо user.city читає значення поля city з об'єкта user.</p>
            </details>
          </div>

          <!-- Task 2 -->
          <div class="hw-task mt-md">
            <div class="hw-task-header">
              <div class="flex items-start">
                <span class="hw-task-number">2</span>
                <div class="hw-task-title">
                  <h4 class="mb-xs">Знайди помилку</h4>
                  <div class="task-meta flex gap-sm text-xs">
                    <span class="badge badge-accent text-xs">Layer A</span>
                    <span class="badge text-xs" style="border: 1px solid var(--border)">fix_bug</span>
                    <span class="text-muted">~2 хв</span>
                  </div>
                </div>
              </div>
              <div class="hw-task-actions flex gap-xs">
                <button class="btn-icon btn-ghost"><Edit3 :size="14"/></button>
                <button class="btn-icon btn-ghost"><RefreshCw :size="14"/></button>
                <button class="btn-icon btn-ghost"><Trash2 :size="14"/></button>
              </div>
            </div>
            <div class="hw-task-content text-sm text-secondary">
              <p>Цей код має помилку. Знайди і виправ:</p>
              <div class="code-block p-sm bg-primary rounded-sm mt-sm font-mono text-xs text-bright">
const cat = {
  name: "Мурка"
  age: 4
};
              </div>
            </div>
            <details class="hw-task-answer mt-sm p-sm bg-success-dim rounded-sm">
              <summary class="text-success text-sm font-bold cursor-pointer">📝 Очікувана відповідь</summary>
              <p class="text-xs text-secondary mt-xs">Пропущена кома після "Мурка". Правильно: <code>name: "Мурка",</code></p>
            </details>
          </div>
          
          <div class="deadline-row mt-lg p-md bg-card border border-border rounded-md flex items-center gap-md">
            <span class="text-sm font-bold">📅 Дедлайн:</span>
            <input type="date" value="2025-05-30" class="input-base text-sm" style="max-width: 150px;">
            <input type="time" value="18:00" class="input-base text-sm" style="max-width: 100px;">
          </div>
        </div>

        <!-- INDIVIDUAL HOMEWORK -->
        <div class="hw-section mt-lg">
          <div class="hw-section-header">
            <div>
              <h2 class="text-xl">🔧 Індивідуальне завдання</h2>
              <p class="text-sm text-muted">Додаткова практика для учнів з проблемами</p>
            </div>
          </div>

          <!-- Петро -->
          <div class="individual-student border border-border rounded-md p-md mb-md bg-black bg-opacity-20">
            <div class="flex-between mb-sm">
              <div class="flex items-center gap-sm">
                <div class="avatar avatar-sm text-xs font-bold" style="background:linear-gradient(135deg,#f87171,#ef4444);">ПК</div>
                <div>
                  <span class="font-bold text-sm">Петро</span>
                  <span class="badge badge-error text-xs ml-sm">синтаксис об'єкта</span>
                </div>
              </div>
              <div class="flex gap-sm">
                <BaseButton variant="primary" size="sm" :isLoading="isGenerating" @click="generateIndividualTask">
                  🤖 Згенерувати
                </BaseButton>
                <BaseButton variant="ghost" size="sm">Пропустити</BaseButton>
              </div>
            </div>
            <p class="text-xs text-muted">5 спроб на кроці "Створення об'єкта" • помилка: пропущена кома • Skill Gate: 2/4</p>
            
            <div v-if="generatedTask" class="mt-md pt-md border-t border-border">
              <h4 class="text-sm font-bold mb-xs">Згенероване завдання:</h4>
              <p class="text-sm text-secondary">{{ generatedTask.taskDescription }}</p>
              <div class="code-block p-sm bg-primary rounded-sm mt-sm font-mono text-xs text-bright">
{{ generatedTask.starterCode }}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

  </div>

  <!-- PUBLISH BAR -->
  <div class="publish-bar fixed bottom-0 left-0 right-0 bg-secondary bg-opacity-90 backdrop-blur border-t border-border p-md z-50 flex-between">
    <div class="text-sm text-secondary">
      2 групових завдань + 1 індивідуальне • Дедлайн: 30.05, 18:00
    </div>
    <div class="flex gap-sm">
      <BaseButton variant="ghost">Зберегти чернетку</BaseButton>
      <BaseButton variant="primary" :isLoading="isPublishing" @click="publishHomework">📤 Опублікувати</BaseButton>
    </div>
  </div>
</template>

<style scoped>
.hw-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 1.5rem;
  align-items: start;
}

.lesson-context {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  position: sticky;
  top: calc(80px + 1.5rem);
}

.context-item {
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border);
  font-size: 0.85rem;
}
.context-item:last-child { border-bottom: none; }
.context-label { color: var(--text-muted); min-width: 90px; flex-shrink: 0; }
.context-value { color: var(--text-bright); }

.struggling-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
  font-size: 0.85rem;
}
.struggling-concept {
  font-size: 0.75rem;
  color: var(--error);
  background: var(--error-dim);
  padding: 0.15rem 0.5rem;
  border-radius: var(--radius-full);
}

.prompt-selector {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  background: var(--accent-dim);
  border: 1px solid rgba(129, 140, 248, 0.2);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  color: var(--accent-bright);
}
.prompt-select {
  background: transparent;
  border: none;
  color: var(--accent-bright);
  font-size: 0.8rem;
  outline: none;
}

.hw-section {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
}

.hw-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.hw-task {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  background: rgba(6, 9, 15, 0.3);
  transition: all var(--transition);
}
.hw-task:hover {
  border-color: var(--border-hover);
}

.hw-task-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: var(--accent-dim);
  color: var(--accent-bright);
  border-radius: 50%;
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
}

.hw-task-title {
  flex: 1;
  margin-left: 0.75rem;
}

.input-base {
  background: var(--bg-primary);
  border: 1px solid var(--border);
  color: var(--text-bright);
  padding: 0.3rem 0.6rem;
  border-radius: var(--radius-sm);
  outline: none;
}

@media (max-width: 900px) {
  .hw-layout {
    grid-template-columns: 1fr;
  }
  .lesson-context { position: static; }
}
</style>
