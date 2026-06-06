<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';

type StepType = 'EXPLANATION' | 'EXAMPLE' | 'PRACTICE' | 'CHECKPOINT' | 'SKILL_GATE' | 'REPAIR' | 'HOMEWORK';
type EditorMode = 'guided' | 'json';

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

interface ContentDraft {
  text: string;
  code: string;
  question: string;
  optionsText: string;
  answer: string;
}

interface ExerciseDraft {
  language: 'javascript' | 'python';
  starterCode: string;
  expectedOutput: string;
  codeIncludesText: string;
  outputIncludesText: string;
}

interface ExerciseAssertion {
  type?: string;
  value?: string;
  message?: string;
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
const editorMode = ref<EditorMode>('guided');
const route = useRoute();
const router = useRouter();
const routeCourseId = computed(() => typeof route.params.courseId === 'string' ? route.params.courseId : '');

const courseForm = ref({ title: '', icon: '', description: '' });
const partForm = ref({ title: '', stepsCount: 0 });
const newThemeTitle = ref('');
const newPartTitles = ref<Record<string, string>>({});
const stepForm = ref({
  type: 'EXPLANATION' as StepType,
  contentJson: '{}',
  exerciseJson: '',
  published: true
});
const contentDraft = ref<ContentDraft>({
  text: '',
  code: '',
  question: '',
  optionsText: '',
  answer: ''
});
const exerciseDraft = ref<ExerciseDraft>({
  language: 'javascript',
  starterCode: '',
  expectedOutput: '',
  codeIncludesText: '',
  outputIncludesText: ''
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

const parseJsonObject = (value: string | null | undefined) => {
  if (!value?.trim()) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const linesFromText = (value: string) => {
  return value
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
};

const assertionLines = (exercise: Record<string, any>, type: 'includes' | 'output_includes') => {
  const assertions = Array.isArray(exercise.assertions) ? exercise.assertions : [];
  return assertions
    .filter(assertion => assertion?.type === type && assertion.value)
    .map(assertion => assertion.value)
    .join('\n');
};

const optionsFromText = computed(() => linesFromText(contentDraft.value.optionsText));

const contentPreview = computed(() => ({
  text: contentDraft.value.text.trim(),
  code: contentDraft.value.code.trim(),
  question: contentDraft.value.question.trim(),
  options: optionsFromText.value,
  answer: contentDraft.value.answer.trim()
}));

const setOrDelete = (target: Record<string, any>, key: string, value: string | string[]) => {
  if (Array.isArray(value)) {
    if (value.length > 0) target[key] = value;
    else delete target[key];
    return;
  }

  const trimmed = value.trim();
  if (trimmed) target[key] = trimmed;
  else delete target[key];
};

const syncDraftsFromJson = () => {
  const content = parseJsonObject(stepForm.value.contentJson);
  const exercise = parseJsonObject(stepForm.value.exerciseJson);
  const language = exercise.language === 'python' ? 'python' : 'javascript';

  contentDraft.value = {
    text: typeof content.text === 'string' ? content.text : '',
    code: typeof content.code === 'string' ? content.code : '',
    question: typeof content.question === 'string' ? content.question : '',
    optionsText: Array.isArray(content.options) ? content.options.join('\n') : '',
    answer: typeof content.answer === 'string' ? content.answer : ''
  };

  exerciseDraft.value = {
    language,
    starterCode: typeof exercise.starterCode === 'string' ? exercise.starterCode : '',
    expectedOutput: typeof exercise.expectedOutput === 'string' ? exercise.expectedOutput : '',
    codeIncludesText: assertionLines(exercise, 'includes'),
    outputIncludesText: assertionLines(exercise, 'output_includes')
  };
};

const setEditorMode = (mode: EditorMode) => {
  if (mode === 'guided') {
    syncDraftsFromJson();
  }
  editorMode.value = mode;
};

const buildContentJson = () => {
  const next = { ...parseJsonObject(stepForm.value.contentJson) };
  setOrDelete(next, 'text', contentDraft.value.text);
  setOrDelete(next, 'code', contentDraft.value.code);
  setOrDelete(next, 'question', contentDraft.value.question);
  setOrDelete(next, 'options', optionsFromText.value);
  setOrDelete(next, 'answer', contentDraft.value.answer);
  return JSON.stringify(next, null, 2);
};

const buildExerciseJson = () => {
  const next = { ...parseJsonObject(stepForm.value.exerciseJson) };
  const existingAssertions: ExerciseAssertion[] = Array.isArray(next.assertions) ? next.assertions : [];
  const messageFor = (type: 'includes' | 'output_includes', value: string) => {
    const existing = existingAssertions.find(assertion => assertion?.type === type && assertion.value === value);
    if (typeof existing?.message === 'string' && existing.message.trim()) return existing.message;
    return type === 'includes' ? `Код має містити: ${value}` : `Вивід має містити: ${value}`;
  };
  const codeIncludes = linesFromText(exerciseDraft.value.codeIncludesText);
  const outputIncludes = linesFromText(exerciseDraft.value.outputIncludesText);
  const assertions = [
    ...codeIncludes.map(value => ({
      type: 'includes',
      value,
      message: messageFor('includes', value)
    })),
    ...outputIncludes.map(value => ({
      type: 'output_includes',
      value,
      message: messageFor('output_includes', value)
    }))
  ];

  setOrDelete(next, 'starterCode', exerciseDraft.value.starterCode);
  setOrDelete(next, 'expectedOutput', exerciseDraft.value.expectedOutput);
  if (assertions.length > 0) next.assertions = assertions;
  else delete next.assertions;

  const hasExerciseConfig = Boolean(
    exerciseDraft.value.starterCode.trim()
    || exerciseDraft.value.expectedOutput.trim()
    || assertions.length > 0
  );

  if (!hasExerciseConfig) return '';
  next.language = exerciseDraft.value.language;
  return JSON.stringify(next, null, 2);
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
    if (routeCourseId.value && courses.value.some(courseItem => courseItem.id === routeCourseId.value)) {
      selectedCourseId.value = routeCourseId.value;
    } else if (!selectedCourseId.value && courses.value.length > 0) {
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
    syncDraftsFromJson();
    return;
  }

  stepForm.value = {
    type: selectedStep.value.type,
    contentJson: formatJson(selectedStep.value.contentJson),
    exerciseJson: formatJson(selectedStep.value.exerciseJson),
    published: selectedStep.value.published
  };
  syncDraftsFromJson();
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

const createTheme = async () => {
  if (!course.value || !newThemeTitle.value.trim()) return;
  isSaving.value = true;
  try {
    const response = await api.post(`/courses/${course.value.id}/themes`, {
      title: newThemeTitle.value
    });
    newThemeTitle.value = '';
    await loadCourse();
    const createdTheme = course.value?.themes.find(theme => theme.id === response.data.id);
    selectedPartId.value = createdTheme?.parts[0]?.id || selectedPartId.value;
    setMessage('Тему створено.');
  } catch (createError) {
    console.error(createError);
    setError('Не вдалося створити тему.');
  } finally {
    isSaving.value = false;
  }
};

const createPart = async (themeId: string) => {
  const title = newPartTitles.value[themeId]?.trim();
  if (!title) return;
  isSaving.value = true;
  try {
    const response = await api.post(`/courses/themes/${themeId}/parts`, { title });
    newPartTitles.value = { ...newPartTitles.value, [themeId]: '' };
    await loadCourse();
    selectedPartId.value = response.data.id;
    setMessage('Частину створено.');
  } catch (createError) {
    console.error(createError);
    setError('Не вдалося створити частину.');
  } finally {
    isSaving.value = false;
  }
};

const createStep = async () => {
  if (!selectedPartId.value) return;
  isSaving.value = true;
  try {
    const response = await api.post(`/courses/parts/${selectedPartId.value}/steps`, {
      type: 'EXPLANATION',
      contentJson: JSON.stringify({ text: 'Новий крок' }, null, 2),
      published: false
    });
    await loadPart();
    selectedStepId.value = response.data.id;
    setMessage('Крок створено.');
  } catch (createError) {
    console.error(createError);
    setError('Не вдалося створити крок.');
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
    const contentJson = editorMode.value === 'guided' ? buildContentJson() : stepForm.value.contentJson;
    const exerciseJson = editorMode.value === 'guided' ? buildExerciseJson() : stepForm.value.exerciseJson;

    validateJson(contentJson, 'Контент');
    if (exerciseJson.trim()) {
      validateJson(exerciseJson, 'Завдання');
    }

    await api.patch(`/courses/steps/${selectedStep.value.id}`, {
      type: stepForm.value.type,
      contentJson,
      exerciseJson: exerciseJson.trim() ? exerciseJson : null,
      published: stepForm.value.published
    });
    stepForm.value.contentJson = contentJson;
    stepForm.value.exerciseJson = exerciseJson;
    await loadPart();
    setMessage('Крок збережено.');
  } catch (saveError: any) {
    console.error(saveError);
    setError(saveError?.message || 'Не вдалося зберегти крок.');
  } finally {
    isSaving.value = false;
  }
};

const selectCourse = (courseId: string) => {
  selectedCourseId.value = courseId;
  if (routeCourseId.value !== courseId) {
    router.push(`/teacher/courses/${courseId}/edit`);
  }
};

watch(selectedCourseId, loadCourse);
watch(routeCourseId, nextCourseId => {
  if (nextCourseId && nextCourseId !== selectedCourseId.value) {
    selectedCourseId.value = nextCourseId;
  }
});
watch(selectedPartId, loadPart);
watch(selectedStepId, applyStepToForm);

onMounted(loadCourses);
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="editor-header mb-lg">
      <div>
        <RouterLink v-if="selectedCourseId" class="btn btn-ghost btn-sm mb-sm" :to="`/teacher/courses/${selectedCourseId}`">
          ← Огляд курсу
        </RouterLink>
        <h1 class="mb-xs">Редактор курсу</h1>
        <p class="text-secondary">Редагування тем, частин, кроків, JSON контенту і публікації.</p>
      </div>
      <div class="editor-header-actions">
        <RouterLink v-if="selectedCourseId" class="btn btn-secondary btn-sm" :to="`/teacher/courses/${selectedCourseId}/generate`">
          🤖 AI
        </RouterLink>
        <BaseButton variant="secondary" size="sm" @click="loadCourse" :isLoading="isLoading">
          Оновити
        </BaseButton>
      </div>
    </div>

    <div v-if="message" class="editor-banner editor-banner--success">{{ message }}</div>
    <div v-if="error" class="editor-banner editor-banner--error">{{ error }}</div>

    <div class="course-tabs mb-lg">
      <button
        v-for="item in courses"
        :key="item.id"
        class="course-tab"
        :class="{ active: item.id === selectedCourseId }"
        @click="selectCourse(item.id)"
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

        <div class="create-box mt-lg">
          <div class="panel-title">Нова тема</div>
          <input
            v-model="newThemeTitle"
            data-testid="new-theme-title"
            class="editor-input"
            type="text"
            placeholder="Наприклад: Обʼєкти"
            @keydown.enter.prevent="createTheme"
          >
          <BaseButton
            data-testid="create-theme-button"
            variant="secondary"
            size="sm"
            block
            :isLoading="isSaving"
            :disabled="!newThemeTitle.trim()"
            @click="createTheme"
          >
            Додати тему
          </BaseButton>
        </div>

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
            <div class="inline-create">
              <input
                v-model="newPartTitles[theme.id]"
                :data-testid="`new-part-title-${theme.id}`"
                class="editor-input"
                type="text"
                placeholder="Нова частина"
                @keydown.enter.prevent="createPart(theme.id)"
              >
              <BaseButton
                :data-testid="`create-part-button-${theme.id}`"
                variant="ghost"
                size="sm"
                :isLoading="isSaving"
                :disabled="!newPartTitles[theme.id]?.trim()"
                @click="createPart(theme.id)"
              >
                Додати
              </BaseButton>
            </div>
          </div>
          <div v-if="course.themes.length === 0" class="empty-state">Створіть першу тему курсу.</div>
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
            <div class="section-title-row">
              <div class="panel-title">Кроки</div>
              <BaseButton
                data-testid="create-step-button"
                variant="secondary"
                size="sm"
                :isLoading="isSaving"
                @click="createStep"
              >
                + Крок
              </BaseButton>
            </div>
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

          <div class="editor-mode-tabs">
            <button
              data-testid="guided-mode-tab"
              class="editor-mode-tab"
              :class="{ active: editorMode === 'guided' }"
              @click="setEditorMode('guided')"
            >
              Конструктор
            </button>
            <button
              data-testid="json-mode-tab"
              class="editor-mode-tab"
              :class="{ active: editorMode === 'json' }"
              @click="setEditorMode('json')"
            >
              JSON
            </button>
          </div>

          <template v-if="editorMode === 'guided'">
            <div class="guided-grid">
              <div class="guided-section">
                <div class="guided-title">Контент кроку</div>
                <label class="field-label">Текст для учня</label>
                <textarea
                  data-testid="step-text-input"
                  v-model="contentDraft.text"
                  class="editor-input editor-textarea"
                  rows="5"
                  placeholder="Що учень має зрозуміти або зробити на цьому кроці"
                ></textarea>

                <label class="field-label">Приклад коду</label>
                <textarea
                  data-testid="step-code-input"
                  v-model="contentDraft.code"
                  class="editor-input code-textarea"
                  spellcheck="false"
                  placeholder="Код, який треба показати зліва як приклад"
                ></textarea>

                <div class="guided-title mt-lg">Перевір себе</div>
                <label class="field-label">Питання</label>
                <input v-model="contentDraft.question" class="editor-input" type="text">

                <label class="field-label">Варіанти відповідей</label>
                <textarea
                  data-testid="step-options-input"
                  v-model="contentDraft.optionsText"
                  class="editor-input compact-textarea"
                  rows="4"
                  placeholder="Один варіант у кожному рядку"
                ></textarea>

                <label class="field-label">Правильна відповідь</label>
                <input v-model="contentDraft.answer" class="editor-input" type="text">
              </div>

              <div class="guided-section">
                <div class="guided-title">Практика</div>
                <label class="field-label">Мова</label>
                <select v-model="exerciseDraft.language" class="editor-input">
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                </select>

                <label class="field-label">Стартовий код</label>
                <textarea
                  data-testid="step-starter-code-input"
                  v-model="exerciseDraft.starterCode"
                  class="editor-input code-textarea"
                  spellcheck="false"
                  placeholder="Код, який учень побачить у редакторі"
                ></textarea>

                <label class="field-label">Очікуваний вивід</label>
                <input
                  v-model="exerciseDraft.expectedOutput"
                  class="editor-input"
                  type="text"
                  placeholder="Наприклад: Masha"
                >

                <label class="field-label">Код має містити</label>
                <textarea
                  v-model="exerciseDraft.codeIncludesText"
                  class="editor-input compact-textarea"
                  rows="4"
                  placeholder="name&#10;age&#10;console.log"
                ></textarea>

                <label class="field-label">Вивід має містити</label>
                <textarea
                  v-model="exerciseDraft.outputIncludesText"
                  class="editor-input compact-textarea"
                  rows="3"
                  placeholder="Один очікуваний фрагмент у рядку"
                ></textarea>
              </div>
            </div>

            <div class="step-preview mt-lg">
              <div class="guided-title">Попередній вигляд для учня</div>
              <p v-if="contentPreview.text" class="text-secondary">{{ contentPreview.text }}</p>
              <pre v-if="contentPreview.code" class="preview-code"><code>{{ contentPreview.code }}</code></pre>
              <div v-if="contentPreview.question" class="preview-question">
                <strong>{{ contentPreview.question }}</strong>
                <div class="preview-options">
                  <span v-for="option in contentPreview.options" :key="option" class="badge badge-accent text-xs">
                    {{ option }}
                  </span>
                </div>
                <small v-if="contentPreview.answer" class="text-muted">Відповідь: {{ contentPreview.answer }}</small>
              </div>
              <div v-if="!contentPreview.text && !contentPreview.code && !contentPreview.question" class="empty-state">
                Заповніть текст, код або питання, щоб побачити превʼю.
              </div>
            </div>
          </template>

          <template v-else>
            <label class="field-label">contentJson</label>
            <textarea data-testid="content-json-input" v-model="stepForm.contentJson" class="editor-input json-textarea" spellcheck="false"></textarea>

            <label class="field-label">exerciseJson</label>
            <textarea data-testid="exercise-json-input" v-model="stepForm.exerciseJson" class="editor-input json-textarea" spellcheck="false" placeholder="Порожньо, якщо крок без вправи"></textarea>
          </template>

          <BaseButton data-testid="save-step-button" variant="primary" block :isLoading="isSaving" @click="saveStep">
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

.editor-header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: flex-end;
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

.create-box {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.24);
}

.create-box .panel-title {
  margin-bottom: 0;
}

.inline-create {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.45rem;
  align-items: center;
  margin-top: 0.45rem;
}

.inline-create .editor-input {
  min-width: 0;
  padding: 0.52rem 0.62rem;
  font-size: 0.8rem;
}

.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.65rem;
}

.section-title-row .panel-title {
  margin-bottom: 0;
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

.editor-mode-tabs {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.25rem;
  margin-bottom: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.36);
}

.editor-mode-tab {
  border: 0;
  border-radius: var(--radius-sm);
  padding: 0.5rem 0.85rem;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  font-weight: 700;
  transition: all var(--transition);
}

.editor-mode-tab.active {
  color: var(--text-bright);
  background: var(--accent-dim);
}

.guided-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
}

.guided-section {
  min-width: 0;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.24);
}

.guided-title {
  color: var(--text-bright);
  font-size: 0.82rem;
  font-weight: 800;
}

.code-textarea {
  min-height: 145px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.5;
  resize: vertical;
}

.compact-textarea {
  min-height: 88px;
  resize: vertical;
}

.step-preview {
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(15, 23, 42, 0.34);
}

.preview-code {
  margin: 0.75rem 0;
  max-height: 220px;
  overflow: auto;
  padding: 0.85rem;
  border-radius: var(--radius-md);
  background: rgba(0, 0, 0, 0.36);
  color: var(--text-bright);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.55;
}

.preview-question {
  padding: 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(129, 140, 248, 0.08);
}

.preview-options {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
  margin: 0.65rem 0;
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

  .guided-grid {
    grid-template-columns: 1fr;
  }
}
</style>
