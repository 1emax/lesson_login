import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const apiDir = resolve(process.cwd(), 'apps/api');
const teacherEmail = process.env.E2E_TEACHER_EMAIL || 'lemaxe@gmail.com';
const teacherPassword = process.env.E2E_TEACHER_PASSWORD || 'LEmax56';
const studentEmail = process.env.E2E_STUDENT_EMAIL || 'masha@skillforge.com';
const studentPassword = process.env.E2E_STUDENT_PASSWORD || 'password123';
const validHeatmapStatuses = ['COMPLETED', 'IN_PROGRESS', 'NOT_STARTED', 'LOCKED', 'PENDING_UNLOCK'];

interface ApiResponse<T> {
  status: number;
  data: T;
}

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
    rows: Array<{ id: string; label: string; cells: Array<{ userId: string; status: string }> }>;
  };
}

interface GenerationSetResponse {
  id: string;
  scopeType: string;
  courseId: string | null;
  variantCount: number;
  pauseMs: number;
  variants: Array<{ id: string; variantIndex: number; status: string; outputJson: string }>;
}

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

const apiRequest = async <T>(
  page: Page,
  token: string | null,
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<ApiResponse<T>> => {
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
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      return { status: response.status, data };
    },
    { token, path, method: options.method || 'GET', body: options.body }
  );
};

test.describe('teacher course area', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('teacher can read course overview while student cannot', async ({ page, browser }) => {
    const teacherToken = await loginAndGetToken(page, teacherEmail, teacherPassword);
    const overview = await apiRequest<CourseOverviewResponse>(page, teacherToken, '/courses/c_python/teacher-overview');

    expect(overview.status).toBe(200);
    expect(overview.data.course).toMatchObject({
      id: 'c_python',
      title: expect.stringContaining('Python')
    });
    expect(overview.data.summary.groupsCount).toBeGreaterThan(0);
    expect(overview.data.summary.studentsCount).toBeGreaterThan(0);
    expect(overview.data.summary.averageProgress).toBeGreaterThanOrEqual(0);
    expect(overview.data.summary.draftStepsCount).toBeGreaterThanOrEqual(0);
    expect(overview.data.summary.publishedStepsCount).toBeGreaterThan(0);
    expect(Array.isArray(overview.data.summary.weakConcepts)).toBe(true);
    expect(overview.data.summary.recentActiveGroup).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String)
      })
    );
    expect(overview.data.groups.length).toBeGreaterThan(0);
    expect(overview.data.groups[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        membersCount: expect.any(Number),
        averageProgress: expect.any(Number),
        helpNeededCount: expect.any(Number)
      })
    );
    expect(overview.data.heatmap.headers.length).toBeGreaterThan(0);
    expect(overview.data.heatmap.headers[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        groupId: expect.any(String),
        groupName: expect.any(String)
      })
    );
    expect(overview.data.heatmap.rows.length).toBeGreaterThan(0);
    expect(overview.data.heatmap.rows[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        label: expect.any(String),
        cells: expect.any(Array)
      })
    );
    for (const row of overview.data.heatmap.rows) {
      expect(row.cells).toHaveLength(overview.data.heatmap.headers.length);
      for (const cell of row.cells) {
        expect(validHeatmapStatuses).toContain(cell.status);
      }
    }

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

  test('dashboard quick actions route to course hub and AI generator', async ({ page }) => {
    await loginAndGetToken(page, teacherEmail, teacherPassword);
    await page.goto('/teacher');

    const quickActions = page.locator('.quick-actions');

    await quickActions.getByText('Редагувати контент').click();
    await expect(page).toHaveURL(/\/teacher\/courses$/);

    await page.goto('/teacher');
    await quickActions.getByText('AI Генерація').click();
    await expect(page).toHaveURL(/\/teacher\/ai-generator$/);
  });
});
