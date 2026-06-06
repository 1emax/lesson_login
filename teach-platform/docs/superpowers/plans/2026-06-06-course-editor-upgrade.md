# Course Editor Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the minimal teacher course editor with a `pages/course-editor.html`-style editor that supports tree navigation, guided step editing, safe step duplicate/move/delete, publishing, and scoped AI links.

**Architecture:** Keep course content mutations in `CoursesService` and expose step-level operations through teacher-only controller endpoints. Split frontend editor UI into focused course-editor components while preserving `TeacherCourseEditorView.vue` as the route-level state owner.

**Tech Stack:** NestJS, Prisma, Vue 3 Composition API, Axios, Vue Router, Playwright smoke tests.

---

## Prerequisites

Implement Slice 1 first so this route exists:

```text
/teacher/courses/:courseId/edit
```

Slice 3 is not required to start this editor work, but generated drafts from
Slice 3 are the main content that benefits from the richer editor.

## File Structure

Create:

- `apps/web/src/api/courseEditor.ts` - typed editor API calls.
- `apps/web/src/components/course-editor/CourseEditorTree.vue` - tree sidebar.
- `apps/web/src/components/course-editor/GuidedStepEditor.vue` - structured step editor.
- `apps/web/src/components/course-editor/StepAssertionRows.vue` - assertion row editor.
- `apps/web/src/components/course-editor/StepAiActionBar.vue` - scoped generator links.
- `e2e/teacher-course-editor.smoke.spec.ts` - editor workflow smoke.

Modify:

- `apps/api/src/courses/courses.controller.ts` - duplicate/move/delete endpoints.
- `apps/api/src/courses/courses.service.ts` - step operations and order compaction.
- `apps/web/src/router/index.ts` - confirm `/teacher/courses/:courseId/edit` route points at the editor view from Slice 1.
- `apps/web/src/views/TeacherCourseEditorView.vue` - replace minimal editor with design-parity layout.

## API Contract

```text
POST /courses/steps/:stepId/duplicate
PATCH /courses/steps/:stepId/move
DELETE /courses/steps/:stepId
```

`PATCH /courses/steps/:stepId/move` body:

```ts
{ direction: 'up' | 'down' }
```

All endpoints use `JwtAuthGuard` and `TeacherGuard`.

### Task 1: Add Editor Smoke Tests

**Files:**
- Create: `e2e/teacher-course-editor.smoke.spec.ts`

- [ ] **Step 1: Create smoke test**

Create `e2e/teacher-course-editor.smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test';
import { loginAs } from './utils/auth';

test.describe('teacher course editor upgrade', () => {
  test('teacher edits guided step fields and uses step actions', async ({ page }) => {
    await loginAs(page, 'lemaxe@gmail.com', 'password123');
    await page.goto('/teacher/courses/c_python/edit');

    await expect(page.getByTestId('course-editor-tree')).toBeVisible();
    await expect(page.getByTestId('course-editor-panel')).toBeVisible();

    await page.getByTestId('tree-step-item').first().click();
    await expect(page.getByTestId('guided-step-editor')).toBeVisible();

    await page.getByTestId('step-title-input').fill('Оновлений крок редактора');
    await page.getByTestId('step-instructions-input').fill('Коротка інструкція для перевірки редактора.');
    await page.getByTestId('code-snippet-label').selectOption('workspace');
    await page.getByTestId('step-save-button').click();
    await expect(page.getByText('Крок збережено')).toBeVisible();

    await page.reload();
    await page.getByTestId('tree-step-item').first().click();
    await expect(page.getByTestId('step-title-input')).toHaveValue('Оновлений крок редактора');

    await page.getByTestId('duplicate-step-button').click();
    await expect(page.getByText('Крок продубльовано')).toBeVisible();

    await page.getByTestId('move-step-down-button').click();
    await expect(page.getByText('Порядок оновлено')).toBeVisible();

    await page.getByTestId('delete-step-button').click();
    await page.getByTestId('confirm-delete-step').click();
    await expect(page.getByText('Чернетку видалено')).toBeVisible();
  });

  test('student cannot open editor route', async ({ page }) => {
    await loginAs(page, 'student1@example.com', 'password123');
    await page.goto('/teacher/courses/c_python/edit');
    await expect(page).toHaveURL(/\/student/);
  });
});
```

- [ ] **Step 2: Run failing smoke**

Run:

```bash
npx playwright test e2e/teacher-course-editor.smoke.spec.ts
```

Expected: fail because the upgraded editor test ids and step operations do not exist.

### Task 2: Add Safe Step Operations To API

**Files:**
- Modify: `apps/api/src/courses/courses.service.ts`
- Modify: `apps/api/src/courses/courses.controller.ts`

- [ ] **Step 1: Add service methods**

In `CoursesService`, add:

```ts
async duplicateStep(stepId: string) {
  const existing = await this.prisma.step.findUnique({ where: { id: stepId } });
  if (!existing) throw new NotFoundException(`Step ${stepId} was not found`);

  const lastStep = await this.prisma.step.findFirst({
    where: { partId: existing.partId },
    orderBy: { order: 'desc' }
  });

  return this.prisma.$transaction(async tx => {
    const created = await tx.step.create({
      data: {
        partId: existing.partId,
        order: (lastStep?.order || 0) + 1,
        type: existing.type,
        contentJson: existing.contentJson,
        exerciseJson: existing.exerciseJson,
        published: false
      }
    });
    await this.recountPartSteps(tx, existing.partId);
    return created;
  });
}

async moveStep(stepId: string, direction: 'up' | 'down') {
  const existing = await this.prisma.step.findUnique({ where: { id: stepId } });
  if (!existing) throw new NotFoundException(`Step ${stepId} was not found`);
  const sibling = await this.prisma.step.findFirst({
    where: {
      partId: existing.partId,
      order: direction === 'up' ? { lt: existing.order } : { gt: existing.order }
    },
    orderBy: { order: direction === 'up' ? 'desc' : 'asc' }
  });
  if (!sibling) return existing;

  await this.prisma.$transaction([
    this.prisma.step.update({ where: { id: existing.id }, data: { order: sibling.order } }),
    this.prisma.step.update({ where: { id: sibling.id }, data: { order: existing.order } })
  ]);
  return this.prisma.step.findUnique({ where: { id: stepId } });
}

async deleteDraftStep(stepId: string) {
  const existing = await this.prisma.step.findUnique({ where: { id: stepId } });
  if (!existing) throw new NotFoundException(`Step ${stepId} was not found`);
  if (existing.published) throw new BadRequestException('Published steps cannot be deleted in the editor');

  return this.prisma.$transaction(async tx => {
    await tx.step.delete({ where: { id: stepId } });
    await this.compactStepOrder(tx, existing.partId);
    await this.recountPartSteps(tx, existing.partId);
    return { deleted: true, stepId };
  });
}

private async recountPartSteps(tx: any, partId: string) {
  const stepsCount = await tx.step.count({ where: { partId } });
  await tx.coursePart.update({ where: { id: partId }, data: { stepsCount } });
}

private async compactStepOrder(tx: any, partId: string) {
  const steps = await tx.step.findMany({ where: { partId }, orderBy: { order: 'asc' } });
  for (const [index, step] of steps.entries()) {
    await tx.step.update({ where: { id: step.id }, data: { order: index + 1 } });
  }
}
```

- [ ] **Step 2: Add controller endpoints**

In `CoursesController`, add:

```ts
@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('steps/:stepId/duplicate')
duplicateStep(@Param('stepId') stepId: string) {
  return this.coursesService.duplicateStep(stepId);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Patch('steps/:stepId/move')
moveStep(@Param('stepId') stepId: string, @Body() body: { direction: 'up' | 'down' }) {
  return this.coursesService.moveStep(stepId, body.direction);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Delete('steps/:stepId')
deleteDraftStep(@Param('stepId') stepId: string) {
  return this.coursesService.deleteDraftStep(stepId);
}
```

Update Nest imports:

```ts
import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
```

- [ ] **Step 3: Run API verification**

Run:

```bash
npm run typecheck --workspace apps/api
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
```

Expected: typecheck passes and role-boundary smoke passes.

### Task 3: Add Frontend Editor API Module

**Files:**
- Create: `apps/web/src/api/courseEditor.ts`

- [ ] **Step 1: Create API helpers**

Create `apps/web/src/api/courseEditor.ts`:

```ts
import { api } from '@/api';

export type StepType = 'EXPLANATION' | 'EXAMPLE' | 'PRACTICE' | 'CHECKPOINT' | 'SKILL_GATE' | 'REPAIR' | 'HOMEWORK';

export interface StepUpdatePayload {
  type?: StepType;
  contentJson?: string;
  exerciseJson?: string | null;
  published?: boolean;
}

export const fetchTeacherCourse = (courseId: string) => api.get(`/courses/${courseId}`);
export const fetchTeacherPart = (partId: string) => api.get(`/courses/parts/${partId}`);
export const updateTeacherStep = (stepId: string, payload: StepUpdatePayload) => api.patch(`/courses/steps/${stepId}`, payload);
export const duplicateTeacherStep = (stepId: string) => api.post(`/courses/steps/${stepId}/duplicate`);
export const moveTeacherStep = (stepId: string, direction: 'up' | 'down') => api.patch(`/courses/steps/${stepId}/move`, { direction });
export const deleteTeacherDraftStep = (stepId: string) => api.delete(`/courses/steps/${stepId}`);
```

- [ ] **Step 2: Run web typecheck**

Run:

```bash
npm run typecheck --workspace apps/web
```

Expected: pass after imports resolve.

### Task 4: Build Course Editor Components

**Files:**
- Create: `apps/web/src/components/course-editor/CourseEditorTree.vue`
- Create: `apps/web/src/components/course-editor/StepAssertionRows.vue`
- Create: `apps/web/src/components/course-editor/GuidedStepEditor.vue`
- Create: `apps/web/src/components/course-editor/StepAiActionBar.vue`

- [ ] **Step 1: Create `CourseEditorTree.vue`**

Create a component with these props/emits:

```vue
<script setup lang="ts">
defineProps<{ course: any; selectedStepId: string }>();
defineEmits<{
  selectPart: [partId: string];
  selectStep: [stepId: string, partId: string];
}>();
</script>

<template>
  <aside data-testid="course-editor-tree" class="tree-sidebar">
    <div class="tree-sidebar-header">
      <h3>Курси</h3>
    </div>
    <div v-for="theme in course.themes" :key="theme.id" class="tree-children">
      <button class="course-tree-item" type="button">
        <span>📖</span>
        <span>{{ theme.title }}</span>
      </button>
      <div v-for="part in theme.parts" :key="part.id" class="tree-children">
        <button class="course-tree-item" type="button" @click="$emit('selectPart', part.id)">
          <span>📝</span>
          <span>{{ part.title }}</span>
        </button>
        <button
          v-for="step in part.steps || []"
          :key="step.id"
          data-testid="tree-step-item"
          class="course-tree-item"
          :class="{ active: step.id === selectedStepId }"
          type="button"
          @click="$emit('selectStep', step.id, part.id)"
        >
          <span class="step-type-dot" :class="step.type.toLowerCase()"></span>
          <span>{{ JSON.parse(step.contentJson || '{}').title || step.type }}</span>
          <span class="badge" :class="step.published ? 'badge-success' : 'badge-warning'">
            {{ step.published ? 'pub' : 'draft' }}
          </span>
        </button>
      </div>
    </div>
  </aside>
</template>
```

- [ ] **Step 2: Create `StepAssertionRows.vue`**

Create rows for assertion editing:

```vue
<script setup lang="ts">
const props = defineProps<{ modelValue: Array<{ type: string; value: string; message: string }> }>();
const emit = defineEmits<{ 'update:modelValue': [value: Array<{ type: string; value: string; message: string }>] }>();

const update = (index: number, key: 'type' | 'value' | 'message', value: string) => {
  const next = props.modelValue.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row);
  emit('update:modelValue', next);
};

const addRow = () => emit('update:modelValue', [...props.modelValue, { type: 'includes', value: '', message: '' }]);
const removeRow = (index: number) => emit('update:modelValue', props.modelValue.filter((_, rowIndex) => rowIndex !== index));
</script>

<template>
  <div class="exercise-builder">
    <div v-for="(row, index) in modelValue" :key="index" class="assertion-row">
      <select :value="row.type" @change="update(index, 'type', ($event.target as HTMLSelectElement).value)">
        <option value="includes">Код містить</option>
        <option value="output_includes">Вивід містить</option>
      </select>
      <input :value="row.value" @input="update(index, 'value', ($event.target as HTMLInputElement).value)">
      <input :value="row.message" @input="update(index, 'message', ($event.target as HTMLInputElement).value)">
      <button type="button" @click="removeRow(index)">×</button>
    </div>
    <button type="button" class="btn btn-ghost btn-sm" @click="addRow">+ Перевірка</button>
  </div>
</template>
```

- [ ] **Step 3: Create `GuidedStepEditor.vue`**

Create a guided editor that emits complete JSON strings:

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import StepAssertionRows from './StepAssertionRows.vue';

const props = defineProps<{ step: any }>();
const emit = defineEmits<{ save: [payload: { type: string; contentJson: string; exerciseJson: string | null; published: boolean }] }>();

const title = ref('');
const instructions = ref('');
const snippetLabel = ref('workspace');
const snippetCode = ref('');
const published = ref(false);
const assertions = ref<Array<{ type: string; value: string; message: string }>>([]);

watch(() => props.step, step => {
  const content = JSON.parse(step?.contentJson || '{}');
  const exercise = JSON.parse(step?.exerciseJson || '{}');
  title.value = content.title || '';
  instructions.value = content.text || '';
  snippetLabel.value = content.codeSnippets?.[0]?.label || 'workspace';
  snippetCode.value = content.codeSnippets?.[0]?.code || content.code || '';
  assertions.value = Array.isArray(exercise.assertions) ? exercise.assertions : [];
  published.value = Boolean(step?.published);
}, { immediate: true });

const contentJson = computed(() => JSON.stringify({
  title: title.value,
  text: instructions.value,
  codeSnippets: snippetCode.value ? [{ label: snippetLabel.value, language: 'python', code: snippetCode.value }] : []
}, null, 2));

const exerciseJson = computed(() => assertions.value.length ? JSON.stringify({ assertions: assertions.value }, null, 2) : null);

const save = () => emit('save', {
  type: props.step.type,
  contentJson: contentJson.value,
  exerciseJson: exerciseJson.value,
  published: published.value
});
</script>

<template>
  <section data-testid="guided-step-editor" class="editor-card">
    <input data-testid="step-title-input" v-model="title" type="text">
    <textarea data-testid="step-instructions-input" v-model="instructions"></textarea>
    <select data-testid="code-snippet-label" v-model="snippetLabel">
      <option value="workspace">workspace</option>
      <option value="runnable">runnable</option>
      <option value="broken-example">broken-example</option>
      <option value="idea-sketch">idea-sketch</option>
    </select>
    <textarea v-model="snippetCode" class="mini-code-editor"></textarea>
    <StepAssertionRows v-model="assertions" />
    <label class="publish-toggle">
      <input v-model="published" type="checkbox">
      Опубліковано
    </label>
    <button data-testid="step-save-button" class="btn btn-primary" @click="save">Зберегти крок</button>
  </section>
</template>
```

- [ ] **Step 4: Create `StepAiActionBar.vue`**

```vue
<script setup lang="ts">
defineProps<{ courseId: string; themeId?: string; partId?: string }>();
</script>

<template>
  <div class="ai-action-bar">
    <span class="ai-label">AI може допомогти з поточним контекстом</span>
    <RouterLink
      class="btn btn-secondary btn-sm"
      :to="partId && themeId ? `/teacher/courses/${courseId}/themes/${themeId}/parts/${partId}/generate` : `/teacher/courses/${courseId}/generate`"
    >
      Згенерувати
    </RouterLink>
  </div>
</template>
```

- [ ] **Step 5: Run web typecheck**

Run:

```bash
npm run typecheck --workspace apps/web
```

Expected: pass after component imports are corrected.

### Task 5: Replace Route-Level Editor Layout

**Files:**
- Modify: `apps/web/src/views/TeacherCourseEditorView.vue`

- [ ] **Step 1: Wire route state and actions**

In `TeacherCourseEditorView.vue`, import the new API and components, then use:

```ts
const route = useRoute();
const courseId = computed(() => String(route.params.courseId));
const course = ref<any | null>(null);
const selectedPartId = ref('');
const selectedStepId = ref('');
const selectedStep = computed(() => {
  return course.value?.themes
    .flatMap((theme: any) => theme.parts)
    .flatMap((part: any) => part.steps || [])
    .find((step: any) => step.id === selectedStepId.value) || null;
});

const loadCourse = async () => {
  const response = await fetchTeacherCourse(courseId.value);
  course.value = response.data;
};

const selectPart = async (partId: string) => {
  selectedPartId.value = partId;
  const response = await fetchTeacherPart(partId);
  const part = course.value.themes.flatMap((theme: any) => theme.parts).find((item: any) => item.id === partId);
  if (part) part.steps = response.data.steps;
  selectedStepId.value = response.data.steps[0]?.id || '';
};

const saveStep = async (payload: StepUpdatePayload) => {
  await updateTeacherStep(selectedStepId.value, payload);
  await selectPart(selectedPartId.value);
  message.value = 'Крок збережено';
};
```

- [ ] **Step 2: Replace template**

Use:

```vue
<template>
  <div v-if="course" class="editor-layout">
    <CourseEditorTree
      :course="course"
      :selected-step-id="selectedStepId"
      @select-part="selectPart"
      @select-step="(stepId, partId) => { selectedPartId = partId; selectedStepId = stepId; }"
    />
    <main data-testid="course-editor-panel" class="editor-panel">
      <StepAiActionBar :course-id="courseId" :part-id="selectedPartId" />
      <GuidedStepEditor v-if="selectedStep" :step="selectedStep" @save="saveStep" />
      <div class="flex gap-sm">
        <button data-testid="duplicate-step-button" class="btn btn-secondary btn-sm" @click="duplicateCurrentStep">Дублювати</button>
        <button data-testid="move-step-down-button" class="btn btn-ghost btn-sm" @click="moveCurrentStepDown">Вниз</button>
        <button data-testid="delete-step-button" class="btn btn-ghost btn-sm" @click="confirmingDelete = true">Видалити</button>
      </div>
      <div v-if="confirmingDelete" class="editor-card">
        <p>Видалити неопубліковану чернетку?</p>
        <button data-testid="confirm-delete-step" class="btn btn-danger btn-sm" @click="deleteCurrentStep">Видалити</button>
      </div>
      <div v-if="message" class="editor-banner editor-banner--success">{{ message }}</div>
    </main>
  </div>
</template>
```

- [ ] **Step 3: Add action methods**

```ts
const duplicateCurrentStep = async () => {
  await duplicateTeacherStep(selectedStepId.value);
  await selectPart(selectedPartId.value);
  message.value = 'Крок продубльовано';
};

const moveCurrentStepDown = async () => {
  await moveTeacherStep(selectedStepId.value, 'down');
  await selectPart(selectedPartId.value);
  message.value = 'Порядок оновлено';
};

const deleteCurrentStep = async () => {
  await deleteTeacherDraftStep(selectedStepId.value);
  await selectPart(selectedPartId.value);
  confirmingDelete.value = false;
  message.value = 'Чернетку видалено';
};
```

- [ ] **Step 4: Run editor smoke**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/teacher-course-editor.smoke.spec.ts
```

Expected: web typecheck passes and editor smoke passes.

### Task 6: Full Slice 4 Verification

**Files:**
- Verify existing code only.

- [ ] **Step 1: Run focused checks**

Run:

```bash
npm run typecheck --workspace apps/api
npm run typecheck --workspace apps/web
npx playwright test e2e/teacher-course-editor.smoke.spec.ts
npx playwright test e2e/teacher-courses.smoke.spec.ts
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
```

Expected: all commands pass.

- [ ] **Step 2: Commit**

Run:

```bash
git add apps/api/src/courses/courses.controller.ts apps/api/src/courses/courses.service.ts apps/web/src/api/courseEditor.ts apps/web/src/components/course-editor apps/web/src/views/TeacherCourseEditorView.vue e2e/teacher-course-editor.smoke.spec.ts
git commit -m "Upgrade teacher course editor"
```

## Self-Review Notes

- Spec coverage: design parity, tree navigation, guided editor, JSON persistence,
  safe step actions, AI links, role boundaries, and responsive behavior are covered.
- Type consistency: step operation names and endpoint paths match across API,
  frontend helpers, and smoke tests.
- Scope: theme/part deletion, analytics, and student learning changes remain
  outside this slice.
