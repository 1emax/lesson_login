# Course Area First Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first working course area slice: course hub, course overview with activity-ordered group tabs, editor route migration, and the AI generator variant shell with durable variant history.

**Architecture:** Keep course overview aggregation in the backend so the frontend renders trusted teacher-only data. Split the teacher course area into focused Vue views: hub, overview, editor, and generator. Store AI generation runs as append-only generation sets with per-variant `GenerationLog` rows so current and older variants remain comparable.

**Tech Stack:** NestJS, Prisma/PostgreSQL, Vue 3 Composition API, Vue Router, Axios API client, Playwright smoke tests, TypeScript.

---

## Scope

This plan implements the first slice from `docs/superpowers/specs/2026-06-06-course-area-route-design.md`.

In scope:

- `/teacher/courses` course hub/list.
- `/teacher/courses/:courseId` course overview.
- `/teacher/courses/:courseId/edit` editor route using the existing editor.
- `/teacher/ai-generator` generic generator shell.
- `/teacher/courses/:courseId/generate` course-scoped generator shell.
- default 3 AI variants, sequential requests, 10 second default pause, changeable controls, one-variant regeneration, append-only variant history.
- teacher-only backend overview data.
- teacher-only backend generation set and variant storage.

Out of scope:

- full P-01/P-02 production-quality prompt content.
- saving accepted AI content into real course drafts.
- focused `/teacher/courses/:courseId/groups/:groupId` page.
- course history or many-to-many course assignment.
- polished AI analytics.

## File Structure

Create:

- `apps/web/src/views/TeacherCourseHubView.vue` - teacher course list and entry actions.
- `apps/web/src/views/TeacherCourseOverviewView.vue` - course-wide summary, group tabs, and progress map.
- `apps/web/src/views/TeacherAiGeneratorView.vue` - generic and scoped AI generator shell with variants.
- `e2e/teacher-course-area.smoke.spec.ts` - route/API coverage for the new course area and variant behavior.

Modify:

- `apps/api/prisma/schema.prisma` - add generation set fields and variant metadata on `GenerationLog`.
- `apps/api/prisma/seed.ts` - seed active prompt templates/versions for generation logging.
- `apps/api/src/courses/courses.controller.ts` - add teacher overview endpoint before `GET /courses/:courseId`.
- `apps/api/src/courses/courses.service.ts` - add teacher overview aggregation helpers.
- `apps/api/src/prompts/prompts.controller.ts` - add generation set endpoints.
- `apps/api/src/prompts/prompts.service.ts` - add generation set orchestration and append-only variants.
- `apps/web/src/router/index.ts` - add hub, overview, editor, and generator routes.
- `apps/web/src/views/TeacherCoursesView.vue` - read `courseId` from route and add links back to overview/generator.
- `apps/web/src/views/TeacherDashboardView.vue` - retarget quick actions.
- `apps/web/src/composables/useI18n.ts` - add new navigation/action labels.
- `e2e/teacher-courses.smoke.spec.ts` - move editor smoke to `/teacher/courses/c_python/edit`.

## Data Contracts

Teacher course overview response:

```ts
interface TeacherCourseOverviewResponse {
  course: {
    id: string;
    title: string;
    icon: string;
    description: string;
  };
  summary: {
    groupsCount: number;
    studentsCount: number;
    averageProgress: number;
    draftStepsCount: number;
    publishedStepsCount: number;
    weakConcepts: string[];
    recentActiveGroup: { id: string; name: string; lastActivityAt: string | null } | null;
  };
  groups: Array<{
    id: string;
    name: string;
    membersCount: number;
    lastActivityAt: string | null;
    averageProgress: number;
    helpNeededCount: number;
  }>;
  heatmap: {
    headers: Array<{ id: string; name: string; groupId: string; groupName: string; lastActivityAt: string | null }>;
    rows: Array<{
      id: string;
      label: string;
      cells: Array<{ userId: string; status: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' | 'LOCKED' | 'PENDING_UNLOCK' }>;
    }>;
  };
}
```

AI generation set response:

```ts
interface GenerationSetResponse {
  id: string;
  scopeType: 'generic' | 'course' | 'theme' | 'part';
  courseId: string | null;
  themeId: string | null;
  partId: string | null;
  variantCount: number;
  pauseMs: number;
  variants: Array<{
    id: string;
    variantIndex: number;
    status: string;
    model: string;
    teacherComments: string | null;
    inputJson: string;
    outputJson: string;
    createdAt: string;
  }>;
}
```

---

### Task 1: Add Teacher Course Overview API

**Files:**
- Modify: `apps/api/src/courses/courses.controller.ts`
- Modify: `apps/api/src/courses/courses.service.ts`
- Test: `e2e/teacher-course-area.smoke.spec.ts`

- [x] **Step 1: Write the failing API smoke test**

Create `e2e/teacher-course-area.smoke.spec.ts` with this initial test:

```ts
import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const apiDir = resolve(process.cwd(), 'apps/api');
const teacherEmail = process.env.E2E_TEACHER_EMAIL || 'lemaxe@gmail.com';
const teacherPassword = process.env.E2E_TEACHER_PASSWORD || 'LEmax56';
const studentEmail = process.env.E2E_STUDENT_EMAIL || 'masha@skillforge.com';
const studentPassword = process.env.E2E_STUDENT_PASSWORD || 'password123';

const seedDatabase = () => {
  execSync('npx prisma db seed', {
    cwd: apiDir,
    stdio: 'inherit'
  });
};

const loginAndGetToken = async (page: Page, email: string, password: string) => {
  await page.goto('/login');
  await page.getByPlaceholder('Електронна пошта').fill(email);
  await page.getByPlaceholder('Пароль').fill(password);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(page).toHaveURL(/\/(student|teacher)/);
  return page.evaluate(() => localStorage.getItem('skillforge-token'));
};

const apiRequest = async <T>(page: Page, token: string | null, path: string, options: { method?: string; body?: unknown } = {}) => {
  return page.evaluate(
    async ({ token: authToken, path: apiPath, method, body }) => {
      const response = await fetch(`http://localhost:3000/api${apiPath}`, {
        method,
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      });
      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      return { status: response.status, data: data as T };
    },
    { token, path, method: options.method || 'GET', body: options.body }
  );
};

interface CourseOverviewResponse {
  course: { id: string; title: string; icon: string; description: string };
  summary: {
    groupsCount: number;
    studentsCount: number;
    averageProgress: number;
    draftStepsCount: number;
    publishedStepsCount: number;
    recentActiveGroup: { id: string; name: string; lastActivityAt: string | null } | null;
  };
  groups: Array<{ id: string; name: string; lastActivityAt: string | null; averageProgress: number }>;
  heatmap: {
    headers: Array<{ id: string; name: string; groupId: string; groupName: string; lastActivityAt: string | null }>;
    rows: Array<{ id: string; label: string; cells: Array<{ userId: string; status: string }> }>;
  };
}

test.describe('teacher course area', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('teacher can read course overview while student cannot', async ({ page, browser }) => {
    const teacherToken = await loginAndGetToken(page, teacherEmail, teacherPassword);
    const overview = await apiRequest<CourseOverviewResponse>(page, teacherToken, '/courses/c_python/teacher-overview');

    expect(overview.status).toBe(200);
    expect(overview.data.course.id).toBe('c_python');
    expect(overview.data.course.title).toContain('Python');
    expect(overview.data.summary.groupsCount).toBeGreaterThan(0);
    expect(overview.data.summary.studentsCount).toBeGreaterThan(0);
    expect(overview.data.groups.length).toBeGreaterThan(0);
    expect(overview.data.heatmap.headers.length).toBeGreaterThan(0);
    expect(overview.data.heatmap.rows.length).toBeGreaterThan(0);

    const activityOrder = overview.data.groups.map(group => group.lastActivityAt ? new Date(group.lastActivityAt).getTime() : 0);
    expect(activityOrder).toEqual([...activityOrder].sort((a, b) => b - a));

    const studentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();
    try {
      const studentToken = await loginAndGetToken(studentPage, studentEmail, studentPassword);
      const denied = await apiRequest(studentPage, studentToken, '/courses/c_python/teacher-overview');
      expect(denied.status).toBe(403);
    } finally {
      await studentContext.close();
    }
  });
});
```

- [x] **Step 2: Run the failing test**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts
```

Expected: fail because `GET /api/courses/c_python/teacher-overview` does not exist or is captured by `GET /courses/:courseId`.

- [x] **Step 3: Add the controller route before `GET(":courseId")`**

In `apps/api/src/courses/courses.controller.ts`, add this method above `@Get(":courseId")`:

```ts
  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get(":courseId/teacher-overview")
  getTeacherCourseOverview(@Param("courseId") courseId: string) {
    return this.coursesService.getTeacherCourseOverview(courseId);
  }
```

- [x] **Step 4: Add service interfaces**

In `apps/api/src/courses/courses.service.ts`, add these interfaces near the existing local interfaces:

```ts
interface CourseOverviewStudent {
  id: string;
  name: string;
  avatarInitials: string;
  groupId: string;
  groupName: string;
  lastActivityAt: Date | null;
}

interface CourseOverviewGroup {
  id: string;
  name: string;
  membersCount: number;
  lastActivityAt: Date | null;
  averageProgress: number;
  helpNeededCount: number;
}
```

- [x] **Step 5: Add the overview service method**

In `CoursesService`, add:

```ts
  async getTeacherCourseOverview(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        themes: {
          orderBy: { order: 'asc' },
          include: {
            parts: {
              orderBy: { order: 'asc' },
              include: {
                steps: { select: { id: true, published: true } }
              }
            }
          }
        },
        groups: {
          include: {
            members: { include: { user: true } },
            sessions: { orderBy: { startedAt: 'desc' }, take: 1 }
          }
        }
      }
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }

    const partIds = course.themes.flatMap(theme => theme.parts.map(part => part.id));
    const stepIds = course.themes.flatMap(theme => theme.parts.flatMap(part => part.steps.map(step => step.id)));
    const allStudents = course.groups.flatMap(group =>
      group.members.map(member => ({
        id: member.user.id,
        name: member.user.name,
        avatarInitials: member.user.avatarInitials || member.user.name.slice(0, 2).toUpperCase(),
        groupId: group.id,
        groupName: group.name,
        lastActivityAt: null
      }))
    );

    const students = await Promise.all(
      allStudents.map(async student => ({
        ...student,
        lastActivityAt: await this.latestStudentCourseActivity(student.id, partIds, stepIds)
      }))
    );

    const groups = await Promise.all(
      course.groups.map(async group => {
        const memberIds = group.members.map(member => member.userId);
        const groupStudents = students.filter(student => student.groupId === group.id);
        const helpNeededCount = await this.prisma.helpRequest.count({
          where: { userId: { in: memberIds }, status: 'OPEN' }
        });
        const averageProgress = await this.averageProgressForUsers(memberIds, partIds);
        const lastActivityAt = this.latestDate([
          ...groupStudents.map(student => student.lastActivityAt),
          group.sessions[0]?.startedAt || null
        ]);

        return {
          id: group.id,
          name: group.name,
          membersCount: group.members.length,
          lastActivityAt,
          averageProgress,
          helpNeededCount
        };
      })
    );

    const orderedGroups = groups.sort((a, b) => {
      const aTime = a.lastActivityAt ? a.lastActivityAt.getTime() : 0;
      const bTime = b.lastActivityAt ? b.lastActivityAt.getTime() : 0;
      return bTime - aTime || a.name.localeCompare(b.name, 'uk');
    });

    const orderedStudents = orderedGroups.flatMap(group =>
      students
        .filter(student => student.groupId === group.id)
        .sort((a, b) => {
          const aTime = a.lastActivityAt ? a.lastActivityAt.getTime() : 0;
          const bTime = b.lastActivityAt ? b.lastActivityAt.getTime() : 0;
          return bTime - aTime || a.name.localeCompare(b.name, 'uk');
        })
    );

    const heatmapRows = await Promise.all(
      course.themes.map(async theme => ({
        id: theme.id,
        label: theme.title,
        cells: await Promise.all(
          orderedStudents.map(async student => ({
            userId: student.id,
            status: await this.themeStatusForUser(student.id, theme.parts.map(part => part.id))
          }))
        )
      }))
    );

    const publishedStepsCount = course.themes.flatMap(theme => theme.parts).flatMap(part => part.steps).filter(step => step.published).length;
    const draftStepsCount = course.themes.flatMap(theme => theme.parts).flatMap(part => part.steps).filter(step => !step.published).length;

    return {
      course: {
        id: course.id,
        title: course.title,
        icon: course.icon || '📚',
        description: course.description || ''
      },
      summary: {
        groupsCount: orderedGroups.length,
        studentsCount: orderedStudents.length,
        averageProgress: await this.averageProgressForUsers(orderedStudents.map(student => student.id), partIds),
        draftStepsCount,
        publishedStepsCount,
        weakConcepts: heatmapRows.filter(row => row.cells.some(cell => cell.status !== 'COMPLETED')).slice(0, 3).map(row => row.label),
        recentActiveGroup: orderedGroups[0]
          ? { id: orderedGroups[0].id, name: orderedGroups[0].name, lastActivityAt: orderedGroups[0].lastActivityAt }
          : null
      },
      groups: orderedGroups,
      heatmap: {
        headers: orderedStudents.map(student => ({
          id: student.id,
          name: student.name.split(' ')[0],
          groupId: student.groupId,
          groupName: student.groupName,
          lastActivityAt: student.lastActivityAt
        })),
        rows: heatmapRows
      }
    };
  }
```

- [x] **Step 6: Add service helpers**

Add these private helpers below `assertJson`:

```ts
  private latestDate(values: Array<Date | null | undefined>) {
    const timestamps = values
      .filter((value): value is Date => Boolean(value))
      .map(value => value.getTime());
    if (timestamps.length === 0) return null;
    return new Date(Math.max(...timestamps));
  }

  private async latestStudentCourseActivity(userId: string, partIds: string[], stepIds: string[]) {
    const [submission, progress, help] = await Promise.all([
      this.prisma.submission.findFirst({
        where: { userId, stepId: { in: stepIds } },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true }
      }),
      this.prisma.partProgress.findFirst({
        where: { userId, partId: { in: partIds } },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true }
      }),
      this.prisma.helpRequest.findFirst({
        where: { userId, partId: { in: partIds } },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true }
      })
    ]);

    return this.latestDate([submission?.createdAt, progress?.updatedAt, help?.updatedAt]);
  }

  private async averageProgressForUsers(userIds: string[], partIds: string[]) {
    if (userIds.length === 0 || partIds.length === 0) return 0;
    const progresses = await this.prisma.partProgress.findMany({
      where: { userId: { in: userIds }, partId: { in: partIds } },
      select: { userId: true, status: true }
    });

    const progressByUser = new Map<string, number>();
    for (const userId of userIds) {
      const completed = progresses.filter(progress => progress.userId === userId && progress.status === ProgressStatus.COMPLETED).length;
      progressByUser.set(userId, Math.round((completed / partIds.length) * 100));
    }

    const total = Array.from(progressByUser.values()).reduce((sum, value) => sum + value, 0);
    return Math.round(total / userIds.length);
  }

  private async themeStatusForUser(userId: string, partIds: string[]) {
    if (partIds.length === 0) return ProgressStatus.NOT_STARTED;
    const progresses = await this.prisma.partProgress.findMany({
      where: { userId, partId: { in: partIds } },
      select: { status: true }
    });

    const completed = progresses.filter(progress => progress.status === ProgressStatus.COMPLETED).length;
    if (completed === partIds.length) return ProgressStatus.COMPLETED;
    if (progresses.some(progress => progress.status === ProgressStatus.IN_PROGRESS)) return ProgressStatus.IN_PROGRESS;
    if (progresses.some(progress => progress.status === ProgressStatus.PENDING_UNLOCK)) return ProgressStatus.PENDING_UNLOCK;
    if (progresses.some(progress => progress.status === ProgressStatus.LOCKED)) return ProgressStatus.LOCKED;
    return ProgressStatus.NOT_STARTED;
  }
```

- [x] **Step 7: Run the test and typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
npx playwright test e2e/teacher-course-area.smoke.spec.ts
```

Expected: API typecheck passes and the new API smoke passes.

- [x] **Step 8: Commit**

Run:

```bash
git add apps/api/src/courses/courses.controller.ts apps/api/src/courses/courses.service.ts e2e/teacher-course-area.smoke.spec.ts
git commit -m "Add teacher course overview API"
```

---

### Task 2: Add Course Hub And Overview Routes

**Files:**
- Create: `apps/web/src/views/TeacherCourseHubView.vue`
- Create: `apps/web/src/views/TeacherCourseOverviewView.vue`
- Modify: `apps/web/src/router/index.ts`
- Modify: `apps/web/src/composables/useI18n.ts`
- Test: `e2e/teacher-course-area.smoke.spec.ts`

- [x] **Step 1: Extend the smoke test for routes**

Append this test to `e2e/teacher-course-area.smoke.spec.ts`:

```ts
test('teacher can navigate course hub and overview', async ({ page }) => {
  await loginAndGetToken(page, teacherEmail, teacherPassword);

  await page.goto('/teacher/courses');
  await expect(page.getByRole('heading', { name: 'Курси' })).toBeVisible();
  await expect(page.getByTestId('course-card-c_python')).toBeVisible();
  await page.getByTestId('open-course-c_python').click();

  await expect(page).toHaveURL(/\/teacher\/courses\/c_python$/);
  await expect(page.getByRole('heading', { name: /Python/ })).toBeVisible();
  await expect(page.getByText(/Карта навичок/)).toBeVisible();
  await expect(page.getByTestId('course-group-tab-all')).toBeVisible();
  await expect(page.getByTestId('course-overview-edit')).toHaveAttribute('href', '/teacher/courses/c_python/edit');
  await expect(page.getByTestId('course-overview-generate')).toHaveAttribute('href', '/teacher/courses/c_python/generate');
});
```

- [x] **Step 2: Run the failing route test**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "teacher can navigate course hub and overview"
```

Expected: fail because the hub and overview views do not exist.

- [x] **Step 3: Create the hub view**

Create `apps/web/src/views/TeacherCourseHubView.vue`:

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';

interface CourseSummary {
  id: string;
  title: string;
  icon?: string;
  description?: string;
}

const courses = ref<CourseSummary[]>([]);
const isLoading = ref(false);
const error = ref('');

const loadCourses = async () => {
  isLoading.value = true;
  error.value = '';
  try {
    const response = await api.get('/courses');
    courses.value = response.data;
  } catch (loadError) {
    console.error(loadError);
    error.value = 'Не вдалося завантажити курси.';
  } finally {
    isLoading.value = false;
  }
};

onMounted(loadCourses);
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="course-hub-header mb-lg">
      <div>
        <h1 class="mb-xs">Курси</h1>
        <p class="text-secondary">Огляд курсів, груп, прогресу і переходи до редагування або AI генерації.</p>
      </div>
      <RouterLink class="btn btn-secondary btn-sm" to="/teacher/ai-generator">🤖 AI Генерація</RouterLink>
    </div>

    <div v-if="error" class="hub-banner hub-banner--error">{{ error }}</div>
    <div v-if="isLoading" class="hub-grid">
      <div v-for="index in 2" :key="index" class="course-card course-card--loading"></div>
    </div>

    <div v-else class="hub-grid">
      <article
        v-for="course in courses"
        :key="course.id"
        class="course-card"
        :data-testid="`course-card-${course.id}`"
      >
        <div class="course-card__icon">{{ course.icon || '📚' }}</div>
        <div class="course-card__body">
          <h2>{{ course.title }}</h2>
          <p>{{ course.description || 'Курс без опису.' }}</p>
        </div>
        <div class="course-card__actions">
          <RouterLink :data-testid="`open-course-${course.id}`" class="btn btn-primary btn-sm" :to="`/teacher/courses/${course.id}`">
            Відкрити
          </RouterLink>
          <RouterLink class="btn btn-ghost btn-sm" :to="`/teacher/courses/${course.id}/edit`">
            Редагувати
          </RouterLink>
          <RouterLink class="btn btn-ghost btn-sm" :to="`/teacher/courses/${course.id}/generate`">
            AI
          </RouterLink>
        </div>
      </article>

      <div v-if="courses.length === 0" class="empty-state">Курсів поки немає.</div>
    </div>
  </div>
</template>

<style scoped>
.course-hub-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.hub-banner {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.hub-banner--error {
  background: var(--error-dim);
  color: var(--error);
  border: 1px solid rgba(248, 113, 113, 0.24);
}

.hub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.course-card {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 1rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1rem;
  min-height: 160px;
}

.course-card--loading {
  min-height: 160px;
  opacity: 0.6;
}

.course-card__icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--accent-dim);
  font-size: 1.8rem;
}

.course-card__body h2 {
  font-size: 1.05rem;
  margin-bottom: 0.35rem;
}

.course-card__body p {
  color: var(--text-secondary);
  font-size: 0.86rem;
  margin: 0;
}

.course-card__actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-self: end;
}

@media (max-width: 640px) {
  .course-hub-header {
    flex-direction: column;
  }
}
</style>
```

- [x] **Step 4: Create the overview view**

Create `apps/web/src/views/TeacherCourseOverviewView.vue`:

```vue
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '@/api';

interface CourseOverviewResponse {
  course: { id: string; title: string; icon: string; description: string };
  summary: {
    groupsCount: number;
    studentsCount: number;
    averageProgress: number;
    draftStepsCount: number;
    publishedStepsCount: number;
    weakConcepts: string[];
    recentActiveGroup: { id: string; name: string; lastActivityAt: string | null } | null;
  };
  groups: Array<{ id: string; name: string; membersCount: number; lastActivityAt: string | null; averageProgress: number; helpNeededCount: number }>;
  heatmap: {
    headers: Array<{ id: string; name: string; groupId: string; groupName: string; lastActivityAt: string | null }>;
    rows: Array<{ id: string; label: string; cells: Array<{ userId: string; status: string }> }>;
  };
}

const route = useRoute();
const overview = ref<CourseOverviewResponse | null>(null);
const selectedGroupId = ref('all');
const isLoading = ref(false);
const error = ref('');

const courseId = computed(() => String(route.params.courseId || ''));
const filteredHeaders = computed(() => {
  const headers = overview.value?.heatmap.headers || [];
  if (selectedGroupId.value === 'all') return headers;
  return headers.filter(header => header.groupId === selectedGroupId.value);
});
const filteredRows = computed(() => {
  const rows = overview.value?.heatmap.rows || [];
  const headers = filteredHeaders.value;
  return rows.map(row => ({
    ...row,
    cells: headers.map(header => row.cells.find(cell => cell.userId === header.id) || { userId: header.id, status: 'NOT_STARTED' })
  }));
});

const statusClass = (status: string) => ({
  'heatmap-cell--green': status === 'COMPLETED',
  'heatmap-cell--yellow': status === 'IN_PROGRESS',
  'heatmap-cell--red': status === 'NOT_STARTED' || status === 'LOCKED' || status === 'PENDING_UNLOCK'
});

const formatDate = (value: string | null) => {
  if (!value) return 'Немає активності';
  return new Date(value).toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

const loadOverview = async () => {
  if (!courseId.value) return;
  isLoading.value = true;
  error.value = '';
  try {
    const response = await api.get(`/courses/${courseId.value}/teacher-overview`);
    overview.value = response.data;
    selectedGroupId.value = 'all';
  } catch (loadError) {
    console.error(loadError);
    error.value = 'Не вдалося завантажити огляд курсу.';
  } finally {
    isLoading.value = false;
  }
};

watch(courseId, loadOverview);
onMounted(loadOverview);
</script>

<template>
  <div class="container-wide mt-xl">
    <div v-if="isLoading" class="overview-card">Завантаження...</div>
    <div v-else-if="error" class="overview-card overview-card--error">{{ error }}</div>
    <div v-else-if="overview">
      <div class="overview-header mb-lg">
        <div>
          <RouterLink class="btn btn-ghost btn-sm mb-md" to="/teacher/courses">← Курси</RouterLink>
          <h1 class="mb-xs">{{ overview.course.icon }} {{ overview.course.title }}</h1>
          <p class="text-secondary">{{ overview.course.description }}</p>
        </div>
        <div class="overview-actions">
          <RouterLink data-testid="course-overview-edit" class="btn btn-secondary btn-sm" :to="`/teacher/courses/${overview.course.id}/edit`">
            Редагувати контент
          </RouterLink>
          <RouterLink data-testid="course-overview-generate" class="btn btn-primary btn-sm" :to="`/teacher/courses/${overview.course.id}/generate`">
            🤖 Згенерувати з AI
          </RouterLink>
        </div>
      </div>

      <div class="summary-grid mb-lg">
        <div class="summary-card"><span>Груп</span><strong>{{ overview.summary.groupsCount }}</strong></div>
        <div class="summary-card"><span>Учнів</span><strong>{{ overview.summary.studentsCount }}</strong></div>
        <div class="summary-card"><span>Середній прогрес</span><strong>{{ overview.summary.averageProgress }}%</strong></div>
        <div class="summary-card"><span>Чернетки</span><strong>{{ overview.summary.draftStepsCount }}</strong></div>
      </div>

      <section class="overview-card">
        <div class="section-heading">
          <div>
            <h2>Карта навичок — {{ overview.course.icon }} {{ overview.course.title }}</h2>
            <p class="text-secondary text-sm">Групи відсортовані за останньою активністю учнів.</p>
          </div>
        </div>

        <div class="group-tabs">
          <button
            data-testid="course-group-tab-all"
            class="group-tab"
            :class="{ active: selectedGroupId === 'all' }"
            type="button"
            @click="selectedGroupId = 'all'"
          >
            Усі групи
          </button>
          <button
            v-for="group in overview.groups"
            :key="group.id"
            class="group-tab"
            :class="{ active: selectedGroupId === group.id }"
            type="button"
            @click="selectedGroupId = group.id"
          >
            {{ group.name }}
            <small>{{ formatDate(group.lastActivityAt) }}</small>
          </button>
        </div>

        <div class="heatmap-container">
          <div class="heatmap-grid" :style="{ gridTemplateColumns: `140px repeat(${filteredHeaders.length}, minmax(92px, 1fr))` }">
            <div class="heatmap-header"></div>
            <div v-for="header in filteredHeaders" :key="header.id" class="heatmap-header">
              <strong>{{ header.name }}</strong>
              <small>{{ header.groupName }}</small>
            </div>
            <template v-for="row in filteredRows" :key="row.id">
              <div class="heatmap-label">{{ row.label }}</div>
              <div
                v-for="cell in row.cells"
                :key="`${row.id}-${cell.userId}`"
                class="heatmap-cell"
                :class="statusClass(cell.status)"
              >
                {{ cell.status === 'COMPLETED' ? '✓' : (cell.status === 'IN_PROGRESS' ? '~' : '✗') }}
              </div>
            </template>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.overview-header,
.section-heading {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}

.overview-actions,
.group-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.summary-card,
.overview-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1rem;
}

.summary-card span {
  color: var(--text-muted);
  font-size: 0.75rem;
}

.summary-card strong {
  display: block;
  margin-top: 0.25rem;
  font-size: 1.5rem;
}

.overview-card--error {
  color: var(--error);
  border-color: rgba(248, 113, 113, 0.24);
}

.group-tabs {
  margin: 1rem 0;
}

.group-tab {
  border: 1px solid var(--border);
  background: rgba(6, 9, 15, 0.35);
  color: var(--text-secondary);
  border-radius: var(--radius-md);
  padding: 0.55rem 0.75rem;
  cursor: pointer;
}

.group-tab.active {
  background: var(--accent-dim);
  border-color: var(--accent);
  color: var(--text-bright);
}

.group-tab small {
  display: block;
  color: var(--text-muted);
  font-size: 0.65rem;
}

.heatmap-container {
  overflow-x: auto;
}

.heatmap-grid {
  display: grid;
  gap: 0.4rem;
  min-width: 720px;
}

.heatmap-header,
.heatmap-label,
.heatmap-cell {
  min-height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
}

.heatmap-header {
  flex-direction: column;
  color: var(--text-secondary);
  font-size: 0.75rem;
}

.heatmap-label {
  justify-content: flex-start;
  color: var(--text-secondary);
  font-size: 0.8rem;
  padding: 0 0.5rem;
}

.heatmap-cell {
  font-weight: 800;
  font-size: 0.8rem;
}

.heatmap-cell--green { background: var(--success-dim); color: var(--success); border: 1px solid rgba(52, 211, 153, 0.3); }
.heatmap-cell--yellow { background: var(--warning-dim); color: var(--warning); border: 1px solid rgba(251, 191, 36, 0.3); }
.heatmap-cell--red { background: var(--error-dim); color: var(--error); border: 1px solid rgba(248, 113, 113, 0.3); }

@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .overview-header,
  .section-heading {
    flex-direction: column;
  }
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
```

- [x] **Step 5: Add routes**

In `apps/web/src/router/index.ts`, add imports:

```ts
import TeacherAiGeneratorView from "@/views/TeacherAiGeneratorView.vue";
import TeacherCourseHubView from "@/views/TeacherCourseHubView.vue";
import TeacherCourseOverviewView from "@/views/TeacherCourseOverviewView.vue";
```

Replace the single course editor route with:

```ts
    { path: "/teacher/courses", component: TeacherCourseHubView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId", component: TeacherCourseOverviewView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/edit", component: TeacherCoursesView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/ai-generator", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/generate", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/themes/:themeId/generate", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/themes/:themeId/parts/:partId/generate", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
```

- [x] **Step 6: Add a temporary generator view so routes compile**

Create `apps/web/src/views/TeacherAiGeneratorView.vue` with this temporary shell. Task 5 replaces this shell with the variant UI:

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const scopeLabel = computed(() => {
  if (route.params.partId) return `Частина ${route.params.partId}`;
  if (route.params.themeId) return `Тема ${route.params.themeId}`;
  if (route.params.courseId) return `Курс ${route.params.courseId}`;
  return 'Новий контент';
});
</script>

<template>
  <div class="container-wide mt-xl">
    <h1 class="mb-sm">🤖 AI Генерація контенту</h1>
    <p class="text-secondary">Контекст: {{ scopeLabel }}</p>
  </div>
</template>
```

- [x] **Step 7: Add i18n keys**

In `apps/web/src/composables/useI18n.ts`, add `nav.aiGenerator` to the `TranslationKey` union and translations:

```ts
  | "nav.aiGenerator"
```

Ukrainian:

```ts
    "nav.aiGenerator": "AI генерація",
```

Russian:

```ts
    "nav.aiGenerator": "AI генерация",
```

- [x] **Step 8: Run checks**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "teacher can navigate course hub and overview"
```

Expected: web typecheck passes and the route smoke passes.

- [x] **Step 9: Commit**

Run:

```bash
git add apps/web/src/views/TeacherCourseHubView.vue apps/web/src/views/TeacherCourseOverviewView.vue apps/web/src/views/TeacherAiGeneratorView.vue apps/web/src/router/index.ts apps/web/src/composables/useI18n.ts e2e/teacher-course-area.smoke.spec.ts
git commit -m "Add teacher course hub and overview routes"
```

---

### Task 3: Migrate Existing Editor To Course Edit Route

**Files:**
- Modify: `apps/web/src/views/TeacherCoursesView.vue`
- Modify: `e2e/teacher-courses.smoke.spec.ts`
- Test: `e2e/teacher-courses.smoke.spec.ts`

- [x] **Step 1: Update the editor smoke route**

In `e2e/teacher-courses.smoke.spec.ts`, replace:

```ts
    await page.goto('/teacher/courses');
```

with:

```ts
    await page.goto('/teacher/courses/c_python/edit');
```

- [x] **Step 2: Run the failing editor smoke**

Run:

```bash
npx playwright test e2e/teacher-courses.smoke.spec.ts
```

Expected: fail because `TeacherCoursesView` does not yet read the route course id consistently.

- [x] **Step 3: Add route awareness to the editor**

At the top of `apps/web/src/views/TeacherCoursesView.vue`, change the imports:

```ts
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
```

Add after `const editorMode = ref<EditorMode>('guided');`:

```ts
const route = useRoute();
const router = useRouter();
const routeCourseId = computed(() => typeof route.params.courseId === 'string' ? route.params.courseId : '');
```

- [x] **Step 4: Respect route course id during load**

Update `loadCourses`:

```ts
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
```

Add this watcher near the existing watchers:

```ts
watch(routeCourseId, nextCourseId => {
  if (nextCourseId && nextCourseId !== selectedCourseId.value) {
    selectedCourseId.value = nextCourseId;
  }
});
```

- [x] **Step 5: Keep URL aligned when switching course tabs**

Add:

```ts
const selectCourse = (courseId: string) => {
  selectedCourseId.value = courseId;
  if (routeCourseId.value !== courseId) {
    router.push(`/teacher/courses/${courseId}/edit`);
  }
};
```

Replace the course tab click:

```vue
        @click="selectedCourseId = item.id"
```

with:

```vue
        @click="selectCourse(item.id)"
```

- [x] **Step 6: Update the editor header links**

Replace the header text block:

```vue
        <h1 class="mb-xs">Курси</h1>
        <p class="text-secondary">Мінімальний редактор для сьогоднішніх уроків: назви, частини, кроки, JSON контенту і публікація.</p>
```

with:

```vue
        <RouterLink v-if="selectedCourseId" class="btn btn-ghost btn-sm mb-sm" :to="`/teacher/courses/${selectedCourseId}`">
          ← Огляд курсу
        </RouterLink>
        <h1 class="mb-xs">Редактор курсу</h1>
        <p class="text-secondary">Редагування тем, частин, кроків, JSON контенту і публікації.</p>
```

Replace the refresh button block:

```vue
      <BaseButton variant="secondary" size="sm" @click="loadCourse" :isLoading="isLoading">
        Оновити
      </BaseButton>
```

with:

```vue
      <div class="editor-header-actions">
        <RouterLink v-if="selectedCourseId" class="btn btn-secondary btn-sm" :to="`/teacher/courses/${selectedCourseId}/generate`">
          🤖 AI
        </RouterLink>
        <BaseButton variant="secondary" size="sm" @click="loadCourse" :isLoading="isLoading">
          Оновити
        </BaseButton>
      </div>
```

Add CSS:

```css
.editor-header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}
```

- [x] **Step 7: Run checks**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/teacher-courses.smoke.spec.ts
```

Expected: typecheck passes and the editor smoke passes at `/teacher/courses/c_python/edit`.

- [x] **Step 8: Commit**

Run:

```bash
git add apps/web/src/views/TeacherCoursesView.vue e2e/teacher-courses.smoke.spec.ts
git commit -m "Move course editor to course edit route"
```

---

### Task 4: Add Generation Set Storage And API

**Files:**
- Modify: `apps/api/prisma/schema.prisma`
- Modify: `apps/api/prisma/seed.ts`
- Modify: `apps/api/src/prompts/prompts.controller.ts`
- Modify: `apps/api/src/prompts/prompts.service.ts`
- Test: `e2e/teacher-course-area.smoke.spec.ts`

- [x] **Step 1: Add failing variant API smoke**

Append this test to `e2e/teacher-course-area.smoke.spec.ts`:

```ts
interface GenerationSetResponse {
  id: string;
  scopeType: string;
  courseId: string | null;
  variantCount: number;
  pauseMs: number;
  variants: Array<{ id: string; variantIndex: number; status: string; outputJson: string }>;
}

test('teacher can create default generation variants and append one regeneration', async ({ page, browser }) => {
  const teacherToken = await loginAndGetToken(page, teacherEmail, teacherPassword);
  const created = await apiRequest<GenerationSetResponse>(page, teacherToken, '/prompts/generation-sets', {
    method: 'POST',
    body: {
      scopeType: 'course',
      courseId: 'c_python',
      variantCount: 3,
      pauseMs: 0,
      teacherComments: 'План теми для тесту'
    }
  });

  expect(created.status).toBe(201);
  expect(created.data.courseId).toBe('c_python');
  expect(created.data.variantCount).toBe(3);
  expect(created.data.pauseMs).toBe(0);
  expect(created.data.variants).toHaveLength(3);
  expect(created.data.variants.map(variant => variant.variantIndex)).toEqual([1, 2, 3]);

  const regenerated = await apiRequest<GenerationSetResponse>(page, teacherToken, `/prompts/generation-sets/${created.data.id}/variants`, {
    method: 'POST',
    body: {
      teacherComments: 'Зроби простіше'
    }
  });

  expect(regenerated.status).toBe(201);
  expect(regenerated.data.variants).toHaveLength(4);
  expect(regenerated.data.variants.map(variant => variant.variantIndex)).toEqual([1, 2, 3, 4]);

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  try {
    const studentToken = await loginAndGetToken(studentPage, studentEmail, studentPassword);
    const denied = await apiRequest(studentPage, studentToken, '/prompts/generation-sets', {
      method: 'POST',
      body: { scopeType: 'course', courseId: 'c_python', variantCount: 3, pauseMs: 0 }
    });
    expect(denied.status).toBe(403);
  } finally {
    await studentContext.close();
  }
});
```

- [x] **Step 2: Run the failing variant API smoke**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "teacher can create default generation variants"
```

Expected: fail because generation set endpoints and schema do not exist.

- [x] **Step 3: Update Prisma schema**

In `apps/api/prisma/schema.prisma`, add this model after `PromptVersion`:

```prisma
model GenerationSet {
  id             String   @id @default(uuid())
  scopeType      String
  courseId       String?
  themeId        String?
  partId         String?
  variantCount   Int      @default(3)
  pauseMs        Int      @default(10000)
  teacherComment String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  logs GenerationLog[]
}
```

Update `GenerationLog`:

```prisma
model GenerationLog {
  id                  String   @id @default(uuid())
  versionId           String
  generationSetId     String?
  variantIndex        Int?
  parentLogId         String?
  inputJson           String
  outputJson          String
  qualityScore        Int?
  model               String   @default("gemini-2.5-flash")
  status              String   @default("GENERATED")
  teacherComments     String?
  acceptedAt          DateTime?
  editedBeforeSave    Boolean  @default(false)
  createdAt           DateTime @default(now())

  version       PromptVersion  @relation(fields: [versionId], references: [id], onDelete: Cascade)
  generationSet GenerationSet? @relation(fields: [generationSetId], references: [id], onDelete: Cascade)
}
```

- [x] **Step 4: Push the schema**

Run from `apps/api`:

```bash
npx prisma db push --schema prisma/schema.prisma
```

Expected: Prisma client regenerates and database schema updates.

- [x] **Step 5: Update seed cleanup and prompt seed**

In `apps/api/prisma/seed.ts`, add generation set cleanup before prompt versions are deleted:

```ts
  await prisma.generationSet.deleteMany();
```

Then add this after users/courses are seeded and before homework data that can rely on prompts:

```ts
  const themePlanTemplate = await prisma.promptTemplate.create({
    data: {
      name: 'P-01 Theme Plan',
      description: 'Generate a course theme structure for teacher review.',
      versions: {
        create: {
          version: 1,
          content: 'Generate a structured course theme plan in Ukrainian. Return JSON only.',
          isActive: true
        }
      }
    },
    include: { versions: true }
  });

  const partContentTemplate = await prisma.promptTemplate.create({
    data: {
      name: 'P-02 Part Content',
      description: 'Generate explanation, examples, and practice steps for a course part.',
      versions: {
        create: {
          version: 1,
          content: 'Generate structured lesson part content in Ukrainian. Return JSON only.',
          isActive: true
        }
      }
    },
    include: { versions: true }
  });

  console.log(`Seeded prompt versions: ${themePlanTemplate.versions[0].id}, ${partContentTemplate.versions[0].id}`);
```

If `seed.ts` already has a better section for prompt seed data, place the block there and keep the same template names.

- [x] **Step 6: Add prompt controller endpoints**

In `apps/api/src/prompts/prompts.controller.ts`, add:

```ts
  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("generation-sets")
  createGenerationSet(@Body() body: {
    scopeType?: string;
    courseId?: string;
    themeId?: string;
    partId?: string;
    variantCount?: number;
    pauseMs?: number;
    teacherComments?: string;
  }) {
    return this.promptsService.createGenerationSet(body);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("generation-sets/:setId/variants")
  addGenerationVariant(
    @Param("setId") setId: string,
    @Body() body: { teacherComments?: string }
  ) {
    return this.promptsService.addGenerationVariant(setId, body.teacherComments || '');
  }
```

Update imports:

```ts
import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
```

- [x] **Step 7: Add prompt service helpers**

In `apps/api/src/prompts/prompts.service.ts`, add:

```ts
interface CreateGenerationSetInput {
  scopeType?: string;
  courseId?: string;
  themeId?: string;
  partId?: string;
  variantCount?: number;
  pauseMs?: number;
  teacherComments?: string;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
```

Add these methods inside `PromptsService`:

```ts
  async createGenerationSet(input: CreateGenerationSetInput) {
    const variantCount = this.clampNumber(input.variantCount, 3, 1, 6);
    const pauseMs = this.clampNumber(input.pauseMs, 10000, 0, 60000);
    const version = await this.getActivePromptVersion('P-01 Theme Plan');

    const generationSet = await this.prisma.generationSet.create({
      data: {
        scopeType: input.scopeType || 'generic',
        courseId: input.courseId || null,
        themeId: input.themeId || null,
        partId: input.partId || null,
        variantCount,
        pauseMs,
        teacherComment: input.teacherComments || null
      }
    });

    for (let index = 1; index <= variantCount; index += 1) {
      if (index > 1 && pauseMs > 0) {
        await delay(pauseMs);
      }
      await this.createVariantLog({
        generationSetId: generationSet.id,
        versionId: version.id,
        variantIndex: index,
        teacherComments: input.teacherComments || '',
        scope: generationSet.scopeType,
        courseId: generationSet.courseId,
        themeId: generationSet.themeId,
        partId: generationSet.partId
      });
    }

    return this.getGenerationSet(generationSet.id);
  }

  async addGenerationVariant(setId: string, teacherComments: string) {
    const generationSet = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!generationSet) {
      throw new Error(`Generation set ${setId} was not found`);
    }

    const version = await this.getActivePromptVersion('P-01 Theme Plan');
    const nextIndex = (generationSet.logs.at(-1)?.variantIndex || generationSet.logs.length) + 1;
    await this.createVariantLog({
      generationSetId: generationSet.id,
      versionId: version.id,
      variantIndex: nextIndex,
      parentLogId: generationSet.logs.at(-1)?.id,
      teacherComments,
      scope: generationSet.scopeType,
      courseId: generationSet.courseId,
      themeId: generationSet.themeId,
      partId: generationSet.partId
    });

    return this.getGenerationSet(generationSet.id);
  }

  private async getGenerationSet(setId: string) {
    const generationSet = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!generationSet) {
      throw new Error(`Generation set ${setId} was not found`);
    }

    return {
      id: generationSet.id,
      scopeType: generationSet.scopeType,
      courseId: generationSet.courseId,
      themeId: generationSet.themeId,
      partId: generationSet.partId,
      variantCount: generationSet.variantCount,
      pauseMs: generationSet.pauseMs,
      variants: generationSet.logs.map(log => ({
        id: log.id,
        variantIndex: log.variantIndex || 0,
        status: log.status,
        model: log.model,
        teacherComments: log.teacherComments,
        inputJson: log.inputJson,
        outputJson: log.outputJson,
        createdAt: log.createdAt
      }))
    };
  }

  private async createVariantLog(input: {
    generationSetId: string;
    versionId: string;
    variantIndex: number;
    parentLogId?: string;
    teacherComments: string;
    scope: string;
    courseId: string | null;
    themeId: string | null;
    partId: string | null;
  }) {
    const inputJson = JSON.stringify({
      scope: input.scope,
      courseId: input.courseId,
      themeId: input.themeId,
      partId: input.partId,
      teacherComments: input.teacherComments,
      variantIndex: input.variantIndex
    });
    const fallback = {
      title: `Варіант ${input.variantIndex}`,
      parts: [
        {
          title: `Чернетка структури ${input.variantIndex}`,
          goal: 'Учитель переглядає і вирішує, чи підходить структура.',
          steps: ['Пояснення', 'Приклад', 'Практика', 'Чекпоінт']
        }
      ]
    };
    const output = await this.aiService.generateJson(
      `Generate variant ${input.variantIndex} for ${input.scope}. Return JSON only. Teacher comments: ${input.teacherComments}`,
      fallback
    );

    return this.prisma.generationLog.create({
      data: {
        versionId: input.versionId,
        generationSetId: input.generationSetId,
        variantIndex: input.variantIndex,
        parentLogId: input.parentLogId || null,
        inputJson,
        outputJson: JSON.stringify(output),
        model: 'gemini-2.5-flash',
        status: 'GENERATED',
        teacherComments: input.teacherComments || null
      }
    });
  }

  private async getActivePromptVersion(templateName: string) {
    const version = await this.prisma.promptVersion.findFirst({
      where: { template: { name: templateName }, isActive: true },
      include: { template: true }
    });
    if (version) return version;

    const template = await this.prisma.promptTemplate.create({
      data: {
        name: templateName,
        description: 'Runtime-created prompt template for development fallback.',
        versions: {
          create: {
            version: 1,
            content: 'Return structured JSON for teacher review.',
            isActive: true
          }
        }
      },
      include: { versions: true }
    });
    return template.versions[0];
  }

  private clampNumber(value: number | undefined, fallback: number, min: number, max: number) {
    if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
  }
```

Replace `throw new Error` with Nest `NotFoundException` if that import is already introduced in this task:

```ts
import { Injectable, NotFoundException } from "@nestjs/common";
```

- [x] **Step 8: Run schema, seed, typecheck, and smoke**

Run:

```bash
npx prisma db push --schema prisma/schema.prisma
npx prisma db seed
npm run typecheck --workspace apps/api
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "teacher can create default generation variants"
```

Run the Prisma commands from `apps/api`. Run the typecheck and Playwright command from the project root.

Expected: schema push succeeds, seed succeeds, API typecheck passes, and the variant API smoke passes.

- [x] **Step 9: Commit**

Run:

```bash
git add apps/api/prisma/schema.prisma apps/api/prisma/seed.ts apps/api/src/prompts/prompts.controller.ts apps/api/src/prompts/prompts.service.ts e2e/teacher-course-area.smoke.spec.ts
git commit -m "Add AI generation variant storage"
```

---

### Task 5: Build AI Generator Variant UI Shell

**Files:**
- Modify: `apps/web/src/views/TeacherAiGeneratorView.vue`
- Test: `e2e/teacher-course-area.smoke.spec.ts`

- [x] **Step 1: Add failing generator UI smoke**

Append this test to `e2e/teacher-course-area.smoke.spec.ts`:

```ts
test('teacher can create and switch AI generation variants in scoped route', async ({ page }) => {
  await loginAndGetToken(page, teacherEmail, teacherPassword);

  await page.goto('/teacher/courses/c_python/generate');
  await expect(page.getByRole('heading', { name: /AI Генерація/ })).toBeVisible();
  await expect(page.getByLabel('Кількість варіантів')).toHaveValue('3');
  await expect(page.getByLabel('Пауза між запитами')).toHaveValue('10000');

  await page.getByLabel('Пауза між запитами').fill('0');
  await page.getByRole('button', { name: /Згенерувати/ }).click();

  await expect(page.getByTestId('variant-tab-1')).toBeVisible();
  await expect(page.getByTestId('variant-tab-2')).toBeVisible();
  await expect(page.getByTestId('variant-tab-3')).toBeVisible();

  await page.getByTestId('variant-tab-2').click();
  await expect(page.getByTestId('active-variant-title')).toContainText('Варіант 2');

  await page.getByLabel('Коментар для перегенерації').fill('Зроби коротше');
  await page.getByRole('button', { name: /Перегенерувати один/ }).click();
  await expect(page.getByTestId('variant-tab-4')).toBeVisible();
});
```

- [x] **Step 2: Run the failing generator UI smoke**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "teacher can create and switch AI generation variants"
```

Expected: fail because the temporary generator shell has no controls.

- [x] **Step 3: Replace generator shell with variant UI**

Replace `apps/web/src/views/TeacherAiGeneratorView.vue` with:

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '@/api';

interface GenerationVariant {
  id: string;
  variantIndex: number;
  status: string;
  model: string;
  teacherComments: string | null;
  inputJson: string;
  outputJson: string;
  createdAt: string;
}

interface GenerationSet {
  id: string;
  scopeType: string;
  courseId: string | null;
  themeId: string | null;
  partId: string | null;
  variantCount: number;
  pauseMs: number;
  variants: GenerationVariant[];
}

const route = useRoute();
const variantCount = ref(3);
const pauseMs = ref(10000);
const teacherComments = ref('');
const regenerationComment = ref('');
const generationSet = ref<GenerationSet | null>(null);
const activeVariantId = ref('');
const isGenerating = ref(false);
const error = ref('');

const scope = computed(() => ({
  scopeType: route.params.partId ? 'part' : (route.params.themeId ? 'theme' : (route.params.courseId ? 'course' : 'generic')),
  courseId: typeof route.params.courseId === 'string' ? route.params.courseId : undefined,
  themeId: typeof route.params.themeId === 'string' ? route.params.themeId : undefined,
  partId: typeof route.params.partId === 'string' ? route.params.partId : undefined
}));

const activeVariant = computed(() => {
  return generationSet.value?.variants.find(variant => variant.id === activeVariantId.value) || generationSet.value?.variants[0] || null;
});

const parsedOutput = computed(() => {
  if (!activeVariant.value) return null;
  try {
    return JSON.parse(activeVariant.value.outputJson);
  } catch {
    return { title: `Варіант ${activeVariant.value.variantIndex}`, raw: activeVariant.value.outputJson };
  }
});

const startGeneration = async () => {
  isGenerating.value = true;
  error.value = '';
  try {
    const response = await api.post('/prompts/generation-sets', {
      ...scope.value,
      variantCount: variantCount.value,
      pauseMs: pauseMs.value,
      teacherComments: teacherComments.value
    });
    generationSet.value = response.data;
    activeVariantId.value = generationSet.value?.variants[0]?.id || '';
  } catch (generateError) {
    console.error(generateError);
    error.value = 'Не вдалося згенерувати варіанти.';
  } finally {
    isGenerating.value = false;
  }
};

const regenerateOne = async () => {
  if (!generationSet.value) return;
  isGenerating.value = true;
  error.value = '';
  try {
    const response = await api.post(`/prompts/generation-sets/${generationSet.value.id}/variants`, {
      teacherComments: regenerationComment.value
    });
    generationSet.value = response.data;
    activeVariantId.value = generationSet.value.variants.at(-1)?.id || '';
    regenerationComment.value = '';
  } catch (generateError) {
    console.error(generateError);
    error.value = 'Не вдалося перегенерувати варіант.';
  } finally {
    isGenerating.value = false;
  }
};
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="generator-layout">
      <aside class="generator-panel">
        <RouterLink v-if="scope.courseId" class="btn btn-ghost btn-sm mb-md" :to="`/teacher/courses/${scope.courseId}`">
          ← До курсу
        </RouterLink>
        <h1 class="mb-sm">🤖 AI Генерація контенту</h1>
        <p class="text-secondary text-sm mb-lg">Варіанти зберігаються і не замінюють попередні результати.</p>

        <label class="form-label" for="variant-count">Кількість варіантів</label>
        <input id="variant-count" v-model.number="variantCount" class="generator-input" type="number" min="1" max="6" aria-label="Кількість варіантів">

        <label class="form-label" for="pause-ms">Пауза між запитами</label>
        <input id="pause-ms" v-model.number="pauseMs" class="generator-input" type="number" min="0" max="60000" step="1000" aria-label="Пауза між запитами">

        <label class="form-label" for="teacher-comments">Коментар для AI</label>
        <textarea id="teacher-comments" v-model="teacherComments" class="generator-input" rows="4" aria-label="Коментар для AI"></textarea>

        <button class="btn btn-primary btn-block mt-md" type="button" :disabled="isGenerating" @click="startGeneration">
          {{ isGenerating ? 'Генерую...' : 'Згенерувати' }}
        </button>
      </aside>

      <main class="generator-output">
        <div v-if="error" class="generator-card generator-card--error">{{ error }}</div>
        <div v-if="!generationSet" class="generator-card generator-empty">
          Запусти генерацію, щоб побачити варіанти.
        </div>

        <template v-else>
          <div class="variant-tabs">
            <button
              v-for="variant in generationSet.variants"
              :key="variant.id"
              :data-testid="`variant-tab-${variant.variantIndex}`"
              class="variant-tab"
              :class="{ active: activeVariantId === variant.id }"
              type="button"
              @click="activeVariantId = variant.id"
            >
              Варіант {{ variant.variantIndex }}
            </button>
          </div>

          <section v-if="activeVariant" class="generator-card">
            <div class="variant-header">
              <div>
                <h2 data-testid="active-variant-title">Варіант {{ activeVariant.variantIndex }}</h2>
                <p class="text-secondary text-sm">{{ activeVariant.model }} • {{ new Date(activeVariant.createdAt).toLocaleString('uk-UA') }}</p>
              </div>
              <span class="badge badge-accent text-xs">{{ activeVariant.status }}</span>
            </div>

            <pre class="variant-json"><code>{{ JSON.stringify(parsedOutput, null, 2) }}</code></pre>

            <div class="regen-box">
              <label class="form-label" for="regen-comment">Коментар для перегенерації</label>
              <div class="regen-row">
                <input id="regen-comment" v-model="regenerationComment" class="generator-input" type="text" aria-label="Коментар для перегенерації">
                <button class="btn btn-secondary btn-sm" type="button" :disabled="isGenerating" @click="regenerateOne">
                  Перегенерувати один
                </button>
              </div>
            </div>
          </section>
        </template>
      </main>
    </div>
  </div>
</template>

<style scoped>
.generator-layout {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 1.5rem;
  align-items: start;
}

.generator-panel,
.generator-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1rem;
}

.generator-panel {
  position: sticky;
  top: calc(var(--topbar-height) + 1rem);
}

.generator-input {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.48);
  color: var(--text);
  padding: 0.65rem 0.75rem;
  font-family: inherit;
  margin-bottom: 0.8rem;
}

.variant-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.variant-tab {
  border: 1px solid var(--border);
  background: rgba(6, 9, 15, 0.4);
  color: var(--text-secondary);
  border-radius: var(--radius-md);
  padding: 0.55rem 0.75rem;
  cursor: pointer;
}

.variant-tab.active {
  color: var(--text-bright);
  border-color: var(--accent);
  background: var(--accent-dim);
}

.variant-header,
.regen-row {
  display: flex;
  gap: 0.75rem;
  justify-content: space-between;
  align-items: flex-start;
}

.variant-json {
  background: var(--bg-code);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1rem;
  overflow-x: auto;
  min-height: 220px;
}

.generator-card--error {
  color: var(--error);
  border-color: rgba(248, 113, 113, 0.24);
}

@media (max-width: 900px) {
  .generator-layout {
    grid-template-columns: 1fr;
  }

  .generator-panel {
    position: static;
  }
}
</style>
```

- [x] **Step 4: Run checks**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "teacher can create and switch AI generation variants"
```

Expected: web typecheck passes and UI smoke passes.

- [x] **Step 5: Commit**

Run:

```bash
git add apps/web/src/views/TeacherAiGeneratorView.vue e2e/teacher-course-area.smoke.spec.ts
git commit -m "Add AI generator variant shell"
```

---

### Task 6: Fix Dashboard And Course Navigation Links

**Files:**
- Modify: `apps/web/src/views/TeacherDashboardView.vue`
- Modify: `apps/web/src/layouts/AppLayout.vue`
- Test: `e2e/teacher-course-area.smoke.spec.ts`

- [ ] **Step 1: Add route smoke for dashboard quick actions**

Append:

```ts
test('dashboard quick actions route to course hub and AI generator', async ({ page }) => {
  await loginAndGetToken(page, teacherEmail, teacherPassword);
  await page.goto('/teacher');

  await page.getByText('Редагувати контент').click();
  await expect(page).toHaveURL(/\/teacher\/courses$/);

  await page.goto('/teacher');
  await page.getByText('AI Генерація').click();
  await expect(page).toHaveURL(/\/teacher\/ai-generator$/);
});
```

- [ ] **Step 2: Run failing quick-action smoke**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "dashboard quick actions"
```

Expected: fail because AI generation still points at analytics.

- [ ] **Step 3: Update dashboard quick actions**

In `apps/web/src/views/TeacherDashboardView.vue`, replace:

```vue
            <div class="quick-action animate-slideUp stagger-3" @click="router.push('/teacher/analytics/ai')">
```

with:

```vue
            <div class="quick-action animate-slideUp stagger-3" @click="router.push('/teacher/ai-generator')">
```

- [ ] **Step 4: Add topbar AI generator link**

In `apps/web/src/layouts/AppLayout.vue`, add after the courses link:

```vue
            <router-link to="/teacher/ai-generator" class="nav-link" active-class="active">{{ t('nav.aiGenerator') }}</router-link>
```

Keep the analytics link because analytics is a separate route.

- [ ] **Step 5: Run checks**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/teacher-course-area.smoke.spec.ts -g "dashboard quick actions"
```

Expected: typecheck passes and quick-action smoke passes.

- [ ] **Step 6: Commit**

Run:

```bash
git add apps/web/src/views/TeacherDashboardView.vue apps/web/src/layouts/AppLayout.vue e2e/teacher-course-area.smoke.spec.ts
git commit -m "Update teacher course and AI navigation"
```

---

### Task 7: Full Verification And Regression Pass

**Files:**
- No production code changes expected.
- Test: existing focused smoke tests.

- [ ] **Step 1: Run API typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
```

Expected: pass.

- [ ] **Step 2: Run web typecheck**

Run:

```bash
npm run typecheck --workspace apps/web
```

Expected: pass.

- [ ] **Step 3: Run course area smoke**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts
```

Expected: all tests pass.

- [ ] **Step 4: Run existing course editor smoke**

Run:

```bash
npx playwright test e2e/teacher-courses.smoke.spec.ts
```

Expected: pass at `/teacher/courses/c_python/edit`.

- [ ] **Step 5: Run role-boundary smoke**

Run:

```bash
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
```

Expected: pass. The new teacher-only course overview and generation endpoints are already covered in `teacher-course-area.smoke.spec.ts`.

- [ ] **Step 6: Run full smoke if time allows**

Run:

```bash
npm run smoke
```

Expected: all smoke tests pass. If runtime is too long, record which focused smokes passed and which full run was not executed.

- [ ] **Step 7: Commit verification-only docs if a note was added**

If implementation notes are added to docs, commit them:

```bash
git add docs
git commit -m "Document course area verification"
```

If no files changed during verification, do not create an empty commit.

---

## Self-Review Notes

Spec coverage:

- Course hub/list is covered by Task 2.
- Course overview and activity-ordered group tabs are covered by Tasks 1 and 2.
- Editor route migration is covered by Task 3.
- Path-based AI generation routes are covered by Tasks 2 and 5.
- Default three variants, 10 second default pause, visible settings, one-variant regeneration, append-only history, and older variant switching are covered by Tasks 4 and 5.
- Teacher-only route/API protection is covered by Tasks 1, 4, and 7.

Known implementation constraint:

- The AI generator in this first slice stores variants and uses the current `AiService` fallback behavior, but it does not yet save accepted content into course drafts. That belongs in the next AI content pipeline plan.
