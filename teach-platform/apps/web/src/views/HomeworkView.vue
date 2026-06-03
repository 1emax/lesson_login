<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';
import { ArrowLeft, Edit3, Trash2, RefreshCw } from '@lucide/vue';

interface HomeworkTask {
  id: string;
  layer?: string;
  type: string;
  title: string;
  prompt: string;
  code?: string;
  answer: string;
  studentId?: string;
  studentName?: string;
  avatarInitials?: string;
  concept?: string;
  reason?: string;
}

const router = useRouter();
const route = useRoute();
const groupId = ref(String(route.query.groupId || 'g_python_a'));
const draft = ref<any>(null);
const groupTasks = ref<HomeworkTask[]>([]);
const individualTasks = ref<HomeworkTask[]>([]);
const deadlineDate = ref('');
const deadlineTime = ref('18:00');
const isLoading = ref(false);
const isPublishing = ref(false);
const message = ref('');
const error = ref('');

const allTasks = computed(() => [...groupTasks.value, ...individualTasks.value]);

const publishSummary = computed(() => {
  return `${groupTasks.value.length} групових завдань + ${individualTasks.value.length} індивідуальних`;
});

const lessonLabel = computed(() => {
  if (!draft.value) return 'Завантаження...';
  const courseLabel = `${draft.value.group.courseIcon} ${draft.value.group.courseTitle}`;
  if (draft.value.group.name.includes(draft.value.group.courseTitle)) {
    return draft.value.group.name;
  }
  return `${courseLabel} — ${draft.value.group.name}`;
});

const loadDraft = async () => {
  isLoading.value = true;
  message.value = '';
  error.value = '';

  try {
    const response = await api.get(`/homework/draft/${groupId.value}`);
    draft.value = response.data;
    groupTasks.value = response.data.draft.groupTasks;
    individualTasks.value = response.data.draft.individualTasks;

    const deadline = new Date(response.data.draft.deadline);
    deadlineDate.value = deadline.toISOString().slice(0, 10);
    deadlineTime.value = deadline.toTimeString().slice(0, 5);
  } catch (loadError) {
    console.error(loadError);
    error.value = 'Не вдалося завантажити чернетку домашнього завдання.';
  } finally {
    isLoading.value = false;
  }
};

const removeTask = (taskId: string) => {
  groupTasks.value = groupTasks.value.filter(task => task.id !== taskId);
  individualTasks.value = individualTasks.value.filter(task => task.id !== taskId);
};

const duplicateTask = (task: HomeworkTask) => {
  const copy = {
    ...task,
    id: `${task.id}-copy-${Date.now()}`,
    title: `${task.title} — варіант`
  };

  if (task.studentId) {
    individualTasks.value.push(copy);
  } else {
    groupTasks.value.push(copy);
  }
};

const addGroupTask = () => {
  groupTasks.value.push({
    id: `group-custom-${Date.now()}`,
    layer: 'custom',
    type: 'short_answer',
    title: 'Нове завдання',
    prompt: 'Опиши завдання для учнів.',
    code: '',
    answer: 'Очікувана відповідь'
  });
};

const regenerateDraft = async () => {
  await loadDraft();
  message.value = 'Чернетку оновлено з даних останнього уроку.';
};

const publishHomework = async () => {
  if (!draft.value) return;

  isPublishing.value = true;
  message.value = '';
  error.value = '';

  try {
    const deadline = new Date(`${deadlineDate.value}T${deadlineTime.value || '18:00'}:00`);
    await api.post('/homework', {
      title: draft.value.draft.title,
      courseId: draft.value.group.courseId,
      deadline: deadline.toISOString(),
      tasksJson: JSON.stringify(allTasks.value)
    });

    message.value = 'Домашнє завдання опубліковано.';
  } catch (publishError) {
    console.error(publishError);
    error.value = 'Не вдалося опублікувати домашнє завдання.';
  } finally {
    isPublishing.value = false;
  }
};

onMounted(loadDraft);
</script>

<template>
  <div class="container-wide mt-xl pb-xl">
    <div class="mb-sm flex items-center gap-md">
      <BaseButton variant="ghost" size="sm" @click="router.push('/teacher')">
        <ArrowLeft :size="16" /> Назад
      </BaseButton>
    </div>

    <div class="page-heading">
      <div>
        <h1 class="mb-sm">📝 Генерація домашнього завдання</h1>
        <p class="text-secondary">
          Урок: {{ lessonLabel }}
        </p>
      </div>
      <BaseButton variant="secondary" :isLoading="isLoading" @click="regenerateDraft">
        <RefreshCw :size="14" /> Оновити з уроку
      </BaseButton>
    </div>

    <div v-if="message" class="banner banner-success mb-lg">{{ message }}</div>
    <div v-if="error" class="banner banner-error mb-lg">{{ error }}</div>

    <div v-if="draft" class="hw-layout">
      <aside class="lesson-context">
        <h3 class="mb-md">📋 Дані уроку</h3>

        <div class="context-item">
          <span class="context-label">Тема:</span>
          <span class="context-value">{{ draft.lesson.topic }}</span>
        </div>
        <div class="context-item">
          <span class="context-label">Частина:</span>
          <span class="context-value">{{ draft.lesson.partTitle }}</span>
        </div>
        <div class="context-item">
          <span class="context-label">Пройшли:</span>
          <span class="context-value">{{ draft.lesson.covered.join(', ') }}</span>
        </div>
        <div class="context-item">
          <span class="context-label">Не дійшли:</span>
          <span class="context-value">{{ draft.lesson.notCovered.join(', ') }}</span>
        </div>
        <div class="context-item">
          <span class="context-label">Тривалість:</span>
          <span class="context-value">{{ draft.lesson.durationMinutes }} хвилин</span>
        </div>
        <div class="context-item">
          <span class="context-label">Учнів:</span>
          <span class="context-value">{{ draft.lesson.studentsCount }} / активні {{ draft.lesson.activeCount }}</span>
        </div>
        <div class="context-item">
          <span class="context-label">Прохідність:</span>
          <span class="context-value">{{ draft.lesson.passRate }}%</span>
        </div>

        <div class="mt-md">
          <h4 class="text-sm font-semibold text-muted mb-sm">📊 Типові помилки</h4>
          <div v-if="draft.lesson.errorPatterns.length > 0" class="flex-col gap-xs">
            <div v-for="pattern in draft.lesson.errorPatterns" :key="pattern.label" class="badge badge-error text-xs">
              {{ pattern.count }} учн.: {{ pattern.label }}
            </div>
          </div>
          <div v-else class="text-xs text-muted">Повторюваних помилок не знайдено.</div>
        </div>

        <div class="struggling-list mt-md">
          <h4 class="text-sm font-semibold text-muted mb-sm">⚠️ Потребують уваги</h4>
          <div v-if="draft.lesson.strugglingStudents.length > 0">
            <div v-for="student in draft.lesson.strugglingStudents" :key="student.id" class="struggling-item">
              <div class="avatar avatar-sm flex-shrink-0">{{ student.avatarInitials || student.name.slice(0, 2) }}</div>
              <span class="text-sm">{{ student.name }}</span>
              <span class="struggling-concept">{{ student.concept }}</span>
            </div>
          </div>
          <div v-else class="text-xs text-muted">Немає окремих repair-завдань.</div>
        </div>
      </aside>

      <main>
        <section class="hw-section">
          <div class="hw-section-header">
            <div>
              <h2 class="text-xl">📋 Групове завдання</h2>
              <p class="text-sm text-muted">Для всіх учнів • редагується перед публікацією</p>
            </div>
            <div class="flex gap-sm">
              <BaseButton variant="secondary" size="sm" @click="regenerateDraft">
                <RefreshCw :size="14" /> Перегенерувати все
              </BaseButton>
              <BaseButton variant="ghost" size="sm" @click="addGroupTask">+ Додати завдання</BaseButton>
            </div>
          </div>

          <article v-for="(task, index) in groupTasks" :key="task.id" class="hw-task">
            <div class="hw-task-header">
              <div class="flex items-start">
                <span class="hw-task-number">{{ index + 1 }}</span>
                <div class="hw-task-title">
                  <input v-model="task.title" class="inline-input title-input">
                  <div class="task-meta flex gap-sm text-xs">
                    <span class="badge badge-accent text-xs">{{ task.layer || 'task' }}</span>
                    <span class="badge text-xs">{{ task.type }}</span>
                  </div>
                </div>
              </div>
              <div class="hw-task-actions flex gap-xs">
                <button class="btn-icon btn-ghost" type="button" title="Редагувати"><Edit3 :size="14"/></button>
                <button class="btn-icon btn-ghost" type="button" title="Дублювати" @click="duplicateTask(task)"><RefreshCw :size="14"/></button>
                <button class="btn-icon btn-ghost" type="button" title="Видалити" @click="removeTask(task.id)"><Trash2 :size="14"/></button>
              </div>
            </div>

            <textarea v-model="task.prompt" class="inline-input prompt-input" rows="2"></textarea>
            <textarea v-model="task.code" class="inline-input code-input" rows="5" spellcheck="false"></textarea>

            <details class="hw-task-answer">
              <summary>📝 Очікувана відповідь</summary>
              <textarea v-model="task.answer" class="inline-input answer-input" rows="2"></textarea>
            </details>
          </article>

          <div class="deadline-row">
            <span class="text-sm font-bold">📅 Дедлайн:</span>
            <input v-model="deadlineDate" type="date" class="input-base text-sm">
            <input v-model="deadlineTime" type="time" class="input-base text-sm">
          </div>
        </section>

        <section class="hw-section">
          <div class="hw-section-header">
            <div>
              <h2 class="text-xl">🔧 Індивідуальне завдання</h2>
              <p class="text-sm text-muted">Repair-практика для учнів з проблемами</p>
            </div>
          </div>

          <article v-for="task in individualTasks" :key="task.id" class="individual-student">
            <div class="flex-between mb-sm">
              <div class="flex items-center gap-sm">
                <div class="avatar avatar-sm text-xs font-bold">{{ task.avatarInitials || task.studentName?.slice(0, 2) }}</div>
                <div>
                  <input v-model="task.title" class="inline-input title-input">
                  <span class="badge badge-error text-xs">{{ task.concept }}</span>
                </div>
              </div>
              <button class="btn-icon btn-ghost" type="button" @click="removeTask(task.id)">
                <Trash2 :size="14"/>
              </button>
            </div>

            <p class="text-xs text-muted mb-sm">{{ task.reason }}</p>
            <textarea v-model="task.prompt" class="inline-input prompt-input" rows="2"></textarea>
            <textarea v-model="task.code" class="inline-input code-input" rows="4" spellcheck="false"></textarea>
          </article>

          <div v-if="individualTasks.length === 0" class="empty-state">Індивідуальних завдань немає.</div>
        </section>
      </main>
    </div>

    <div v-else class="empty-state mt-xl">Завантаження чернетки...</div>
  </div>

  <div class="publish-bar">
    <div class="text-sm text-secondary">
      {{ publishSummary }} • Дедлайн: {{ deadlineDate || 'не задано' }}, {{ deadlineTime }}
    </div>
    <div class="flex gap-sm">
      <BaseButton variant="ghost" @click="loadDraft">Скинути зміни</BaseButton>
      <BaseButton
        data-testid="publish-homework-button"
        variant="primary"
        :isLoading="isPublishing"
        @click="publishHomework"
      >
        📤 Опублікувати
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
.pb-xl {
  padding-bottom: 90px;
}

.page-heading,
.hw-section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.banner {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}

.banner-success {
  background: var(--success-dim);
  border: 1px solid var(--success);
  color: var(--success);
}

.banner-error {
  background: var(--error-dim);
  border: 1px solid var(--error);
  color: var(--error);
}

.hw-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 1.5rem;
  align-items: start;
}

.lesson-context,
.hw-section {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
}

.lesson-context {
  position: sticky;
  top: calc(var(--topbar-height) + 1.5rem);
}

.context-item {
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border);
  font-size: 0.85rem;
}

.context-item:last-child {
  border-bottom: none;
}

.context-label {
  color: var(--text-muted);
  min-width: 90px;
  flex-shrink: 0;
}

.context-value {
  color: var(--text-bright);
}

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

.hw-section {
  margin-bottom: 1.5rem;
}

.hw-task,
.individual-student {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  margin-bottom: 1rem;
  background: rgba(6, 9, 15, 0.3);
}

.hw-task-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.75rem;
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

.task-meta {
  margin-top: 0.35rem;
}

.inline-input {
  width: 100%;
  color: var(--text);
  background: rgba(6, 9, 15, 0.35);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.55rem 0.65rem;
  outline: none;
}

.inline-input:focus {
  border-color: var(--accent);
}

.title-input {
  font-weight: 800;
  color: var(--text-bright);
}

.prompt-input {
  margin-bottom: 0.65rem;
  resize: vertical;
}

.code-input {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  line-height: 1.55;
  resize: vertical;
}

.answer-input {
  margin-top: 0.55rem;
  resize: vertical;
}

.hw-task-answer {
  margin-top: 0.75rem;
  padding: 0.6rem 0.75rem;
  background: var(--success-dim);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  color: var(--success);
}

.hw-task-answer summary {
  cursor: pointer;
  font-weight: 700;
}

.deadline-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: rgba(6, 9, 15, 0.25);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.empty-state {
  color: var(--text-muted);
  border: 1px dashed var(--border);
  border-radius: var(--radius-md);
  padding: 1rem;
  text-align: center;
}

.publish-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(6, 9, 15, 0.95);
  backdrop-filter: blur(12px);
  border-top: 1px solid var(--border);
  padding: 0.75rem 1.5rem;
  z-index: 50;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

@media (max-width: 920px) {
  .hw-layout {
    grid-template-columns: 1fr;
  }

  .lesson-context {
    position: static;
  }

  .publish-bar,
  .page-heading,
  .hw-section-header {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
