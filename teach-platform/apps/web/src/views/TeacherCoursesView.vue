<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';

type StepType = 'EXPLANATION' | 'EXAMPLE' | 'PRACTICE' | 'CHECKPOINT' | 'SKILL_GATE' | 'REPAIR' | 'HOMEWORK';

interface CourseSummary {
  id: string;
  title: string;
  icon?: string;
  description?: string;
}

interface CoursePart {
  id: string;
  title: string;
  stepsCount: number;
}

interface Theme {
  id: string;
  title: string;
  parts: CoursePart[];
}

interface CourseDetail extends CourseSummary {
  themes: Theme[];
}

interface Step {
  id: string;
  order: number;
  type: StepType;
  contentJson: string;
  exerciseJson: string | null;
  published: boolean;
}

const courses = ref<CourseSummary[]>([]);
const selectedCourseId = ref('');
const course = ref<CourseDetail | null>(null);
const selectedPartId = ref('');
const partSteps = ref<Step[]>([]);
const selectedStepId = ref('');
const isLoading = ref(false);
const isSaving = ref(false);
const message = ref('');
const error = ref('');

const courseForm = ref({ title: '', icon: '', description: '' });
const partForm = ref({ title: '', stepsCount: 0 });
const stepForm = ref({
  type: 'EXPLANATION' as StepType,
  contentJson: '{}',
  exerciseJson: '',
  published: true
});

const stepTypes: StepType[] = ['EXPLANATION', 'EXAMPLE', 'PRACTICE', 'CHECKPOINT', 'SKILL_GATE', 'REPAIR', 'HOMEWORK'];

const selectedPart = computed(() => {
  return course.value?.themes.flatMap(theme => theme.parts).find(part => part.id === selectedPartId.value) || null;
});

const selectedStep = computed(() => {
  return partSteps.value.find(step => step.id === selectedStepId.value) || null;
});

const formatJson = (value: string | null | undefined) => {
  if (!value) return '';
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
};

const setMessage = (text: string) => {
  message.value = text;
  error.value = '';
};

const setError = (text: string) => {
  error.value = text;
  message.value = '';
};

const validateJson = (value: string, label: string) => {
  if (!value.trim()) return;
  try {
    JSON.parse(value);
  } catch {
    throw new Error(`${label}: JSON має бути валідним`);
  }
};

const loadCourses = async () => {
  isLoading.value = true;
  try {
    const response = await api.get('/courses');
    courses.value = response.data;
    if (!selectedCourseId.value && courses.value.length > 0) {
      selectedCourseId.value = courses.value[0].id;
    }
  } catch (loadError) {
    console.error(loadError);
    setError('Не вдалося завантажити курси.');
  } finally {
    isLoading.value = false;
  }
};

const loadCourse = async () => {
  if (!selectedCourseId.value) return;
  isLoading.value = true;
  try {
    const response = await api.get(`/courses/${selectedCourseId.value}`);
    course.value = response.data;
    courseForm.value = {
      title: course.value?.title || '',
      icon: course.value?.icon || '',
      description: course.value?.description || ''
    };

    const firstPart = course.value?.themes.flatMap(theme => theme.parts)[0];
    selectedPartId.value = firstPart?.id || '';
  } catch (loadError) {
    console.error(loadError);
    setError('Не вдалося завантажити курс.');
  } finally {
    isLoading.value = false;
  }
};

const loadPart = async () => {
  if (!selectedPartId.value) {
    partSteps.value = [];
    selectedStepId.value = '';
    return;
  }

  try {
    const response = await api.get(`/courses/parts/${selectedPartId.value}`);
    partSteps.value = response.data.steps || [];
    partForm.value = {
      title: response.data.title || '',
      stepsCount: response.data.stepsCount || partSteps.value.length
    };
    selectedStepId.value = partSteps.value[0]?.id || '';
  } catch (loadError) {
    console.error(loadError);
    setError('Не вдалося завантажити частину курсу.');
  }
};

const applyStepToForm = () => {
  if (!selectedStep.value) {
    stepForm.value = {
      type: 'EXPLANATION',
      contentJson: '{}',
      exerciseJson: '',
      published: true
    };
    return;
  }

  stepForm.value = {
    type: selectedStep.value.type,
    contentJson: formatJson(selectedStep.value.contentJson),
    exerciseJson: formatJson(selectedStep.value.exerciseJson),
    published: selectedStep.value.published
  };
};

const saveCourse = async () => {
  if (!course.value) return;
  isSaving.value = true;
  try {
    await api.patch(`/courses/${course.value.id}`, courseForm.value);
    await loadCourses();
    await loadCourse();
    setMessage('Курс збережено.');
  } catch (saveError) {
    console.error(saveError);
    setError('Не вдалося зберегти курс.');
  } finally {
    isSaving.value = false;
  }
};

const savePart = async () => {
  if (!selectedPart.value) return;
  isSaving.value = true;
  try {
    await api.patch(`/courses/parts/${selectedPart.value.id}`, {
      title: partForm.value.title,
      stepsCount: Number(partForm.value.stepsCount) || partSteps.value.length
    });
    await loadCourse();
    setMessage('Частину збережено.');
  } catch (saveError) {
    console.error(saveError);
    setError('Не вдалося зберегти частину.');
  } finally {
    isSaving.value = false;
  }
};

const saveStep = async () => {
  if (!selectedStep.value) return;
  isSaving.value = true;
  try {
    validateJson(stepForm.value.contentJson, 'Контент');
    if (stepForm.value.exerciseJson.trim()) {
      validateJson(stepForm.value.exerciseJson, 'Завдання');
    }

    await api.patch(`/courses/steps/${selectedStep.value.id}`, {
      type: stepForm.value.type,
      contentJson: stepForm.value.contentJson,
      exerciseJson: stepForm.value.exerciseJson.trim() ? stepForm.value.exerciseJson : null,
      published: stepForm.value.published
    });
    await loadPart();
    setMessage('Крок збережено.');
  } catch (saveError: any) {
    console.error(saveError);
    setError(saveError?.message || 'Не вдалося зберегти крок.');
  } finally {
    isSaving.value = false;
  }
};

watch(selectedCourseId, loadCourse);
watch(selectedPartId, loadPart);
watch(selectedStepId, applyStepToForm);

onMounted(loadCourses);
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="editor-header mb-lg">
      <div>
        <h1 class="mb-xs">Курси</h1>
        <p class="text-secondary">Мінімальний редактор для сьогоднішніх уроків: назви, частини, кроки, JSON контенту і публікація.</p>
      </div>
      <BaseButton variant="secondary" size="sm" @click="loadCourse" :isLoading="isLoading">
        Оновити
      </BaseButton>
    </div>

    <div v-if="message" class="editor-banner editor-banner--success">{{ message }}</div>
    <div v-if="error" class="editor-banner editor-banner--error">{{ error }}</div>

    <div class="course-tabs mb-lg">
      <button
        v-for="item in courses"
        :key="item.id"
        class="course-tab"
        :class="{ active: item.id === selectedCourseId }"
        @click="selectedCourseId = item.id"
      >
        <span>{{ item.icon || '📚' }}</span>
        <span>{{ item.title }}</span>
      </button>
    </div>

    <div v-if="course" class="editor-grid">
      <section class="editor-panel">
        <div class="panel-title">Курс</div>
        <label class="field-label">Назва</label>
        <input v-model="courseForm.title" class="editor-input" type="text">

        <label class="field-label">Іконка</label>
        <input v-model="courseForm.icon" class="editor-input" type="text">

        <label class="field-label">Опис</label>
        <textarea v-model="courseForm.description" class="editor-input editor-textarea" rows="4"></textarea>

        <BaseButton variant="primary" block :isLoading="isSaving" @click="saveCourse">
          Зберегти курс
        </BaseButton>

        <div class="parts-list mt-xl">
          <div class="panel-title">Частини</div>
          <div v-for="theme in course.themes" :key="theme.id" class="theme-block">
            <div class="theme-title">{{ theme.title }}</div>
            <button
              v-for="part in theme.parts"
              :key="part.id"
              class="part-row"
              :class="{ active: part.id === selectedPartId }"
              @click="selectedPartId = part.id"
            >
              <span>{{ part.title }}</span>
              <small>{{ part.stepsCount }} кроків</small>
            </button>
          </div>
        </div>
      </section>

      <section class="editor-panel">
        <div class="panel-title">Частина</div>
        <div v-if="selectedPart">
          <label class="field-label">Назва частини</label>
          <input v-model="partForm.title" class="editor-input" type="text">

          <label class="field-label">Кількість кроків</label>
          <input v-model.number="partForm.stepsCount" class="editor-input" type="number" min="0">

          <BaseButton variant="primary" block :isLoading="isSaving" @click="savePart">
            Зберегти частину
          </BaseButton>

          <div class="steps-list mt-xl">
            <div class="panel-title">Кроки</div>
            <button
              v-for="step in partSteps"
              :key="step.id"
              class="step-row"
              :class="{ active: step.id === selectedStepId }"
              @click="selectedStepId = step.id"
            >
              <span>#{{ step.order }} {{ step.type }}</span>
              <small>{{ step.published ? 'Опубліковано' : 'Чернетка' }}</small>
            </button>
            <div v-if="partSteps.length === 0" class="empty-state">Кроків поки немає.</div>
          </div>
        </div>
        <div v-else class="empty-state">Оберіть частину.</div>
      </section>

      <section class="editor-panel step-editor">
        <div class="panel-title">Крок</div>
        <div v-if="selectedStep">
          <div class="step-meta mb-md">
            <span>{{ selectedStep.id }}</span>
            <span>Порядок: {{ selectedStep.order }}</span>
          </div>

          <label class="field-label">Тип</label>
          <select v-model="stepForm.type" class="editor-input">
            <option v-for="type in stepTypes" :key="type" :value="type">{{ type }}</option>
          </select>

          <label class="check-row">
            <input v-model="stepForm.published" type="checkbox">
            <span>Опубліковано для учнів</span>
          </label>

          <label class="field-label">contentJson</label>
          <textarea v-model="stepForm.contentJson" class="editor-input json-textarea" spellcheck="false"></textarea>

          <label class="field-label">exerciseJson</label>
          <textarea v-model="stepForm.exerciseJson" class="editor-input json-textarea" spellcheck="false" placeholder="Порожньо, якщо крок без вправи"></textarea>

          <BaseButton variant="primary" block :isLoading="isSaving" @click="saveStep">
            Зберегти крок
          </BaseButton>
        </div>
        <div v-else class="empty-state">Оберіть крок.</div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.editor-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.editor-banner {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.editor-banner--success {
  background: var(--success-dim);
  color: var(--success);
  border: 1px solid rgba(52, 211, 153, 0.24);
}

.editor-banner--error {
  background: var(--error-dim);
  color: var(--error);
  border: 1px solid rgba(248, 113, 113, 0.24);
}

.course-tabs {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.course-tab,
.part-row,
.step-row {
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-secondary);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition);
  text-align: left;
}

.course-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  font-weight: 700;
}

.course-tab.active,
.part-row.active,
.step-row.active {
  border-color: var(--accent);
  color: var(--text-bright);
  background: var(--accent-dim);
}

.editor-grid {
  display: grid;
  grid-template-columns: 300px 320px 1fr;
  gap: 1rem;
  align-items: start;
}

.editor-panel {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1rem;
}

.panel-title {
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--text-bright);
  margin-bottom: 0.9rem;
}

.field-label {
  display: block;
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-bottom: 0.35rem;
  margin-top: 0.85rem;
}

.editor-input {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.48);
  color: var(--text);
  padding: 0.65rem 0.75rem;
  font-family: inherit;
  outline: none;
}

.editor-input:focus {
  border-color: var(--accent);
}

.editor-textarea {
  resize: vertical;
}

.json-textarea {
  min-height: 190px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.5;
  resize: vertical;
}

.theme-block {
  margin-bottom: 1rem;
}

.theme-title {
  color: var(--text-muted);
  font-size: 0.75rem;
  font-weight: 700;
  margin-bottom: 0.4rem;
}

.part-row,
.step-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  margin-bottom: 0.45rem;
}

.part-row small,
.step-row small,
.step-meta {
  color: var(--text-muted);
  font-size: 0.72rem;
}

.step-meta {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}

.check-row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin: 1rem 0;
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.empty-state {
  color: var(--text-muted);
  border: 1px dashed var(--border);
  border-radius: var(--radius-md);
  padding: 1rem;
  text-align: center;
  font-size: 0.85rem;
}

@media (max-width: 1100px) {
  .editor-grid {
    grid-template-columns: 1fr;
  }
}
</style>
