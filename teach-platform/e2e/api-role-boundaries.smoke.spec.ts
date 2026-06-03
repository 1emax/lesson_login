import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const apiDir = resolve(process.cwd(), 'apps/api');
const teacherEmail = process.env.E2E_TEACHER_EMAIL || 'lemaxe@gmail.com';
const teacherPassword = process.env.E2E_TEACHER_PASSWORD || 'LEmax56';
const studentEmail = process.env.E2E_STUDENT_EMAIL || 'masha@skillforge.com';
const studentPassword = process.env.E2E_STUDENT_PASSWORD || 'password123';

interface ApiResponse<T> {
  status: number;
  data: T | null;
}

interface StepResponse {
  id: string;
}

interface PartResponse {
  steps: StepResponse[];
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

const apiStatus = async (page: Page, token: string | null, path: string) => {
  return page.evaluate(
    async ({ token: authToken, path: apiPath }) => {
      const response = await fetch(`http://localhost:3000/api${apiPath}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined
      });
      return response.status;
    },
    { token, path }
  );
};

const apiRequest = async (
  page: Page,
  token: string | null,
  path: string,
  options: { method?: string; body?: unknown } = {}
) : Promise<ApiResponse<unknown>> => {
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
      return { status: response.status, data };
    },
    { token, path, method: options.method || 'GET', body: options.body }
  );
};

test.describe('api role boundaries smoke', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('student cannot call teacher-only APIs while teacher can', async ({ page, browser }) => {
    const studentToken = await loginAndGetToken(page, studentEmail, studentPassword);

    await expect(await apiStatus(page, studentToken, '/students/dashboard')).toBe(403);
    await expect(await apiStatus(page, studentToken, '/students/groups')).toBe(403);
    await expect(await apiStatus(page, studentToken, '/progress/pending')).toBe(403);
    await expect(await apiStatus(page, studentToken, '/prompts/analytics')).toBe(403);
    await expect(await apiStatus(page, studentToken, '/lessons/live/g_python_a')).toBe(403);

    const teacherContext = await browser.newContext();
    const teacherPage = await teacherContext.newPage();
    try {
      const teacherToken = await loginAndGetToken(teacherPage, teacherEmail, teacherPassword);
      await expect(await apiStatus(teacherPage, teacherToken, '/students/dashboard')).toBe(200);
      await expect(await apiStatus(teacherPage, teacherToken, '/students/groups')).toBe(200);
      await expect(await apiStatus(teacherPage, teacherToken, '/progress/pending')).toBe(200);
      await expect(await apiStatus(teacherPage, teacherToken, '/prompts/analytics')).toBe(200);
      await expect(await apiStatus(teacherPage, teacherToken, '/lessons/live/g_python_a')).toBe(200);
    } finally {
      await teacherContext.close();
    }
  });

  test('students cannot read or submit unpublished or locked lesson content', async ({ page, browser }) => {
    const teacherContext = await browser.newContext();
    const teacherPage = await teacherContext.newPage();
    let draftStepId = '';

    try {
      const teacherToken = await loginAndGetToken(teacherPage, teacherEmail, teacherPassword);
      const createDraft = await apiRequest(teacherPage, teacherToken, '/courses/parts/p_python_objects/steps', {
        method: 'POST',
        body: {
          type: 'PRACTICE',
          contentJson: JSON.stringify({ text: 'Чернетка для вчителя', code: 'print("draft")' }),
          exerciseJson: JSON.stringify({ starterCode: 'print("draft")', language: 'python' }),
          published: false
        }
      });

      expect(createDraft.status).toBe(201);
      draftStepId = (createDraft.data as StepResponse).id;

      const teacherPart = await apiRequest(teacherPage, teacherToken, '/courses/parts/p_python_objects');
      expect(teacherPart.status).toBe(200);
      expect((teacherPart.data as PartResponse).steps.some(step => step.id === draftStepId)).toBe(true);
    } finally {
      await teacherContext.close();
    }

    const studentToken = await loginAndGetToken(page, studentEmail, studentPassword);
    const studentPart = await apiRequest(page, studentToken, '/courses/parts/p_python_objects');

    expect(studentPart.status).toBe(200);
    expect((studentPart.data as PartResponse).steps.some(step => step.id === draftStepId)).toBe(false);

    const submitDraft = await apiRequest(page, studentToken, `/courses/p_python_objects/steps/${draftStepId}/submit`, {
      method: 'POST',
      body: {
        code: 'print("draft")',
        language: 'python'
      }
    });
    expect(submitDraft.status).toBe(404);

    const webStudentContext = await browser.newContext();
    const webStudentPage = await webStudentContext.newPage();
    try {
      const webStudentToken = await loginAndGetToken(webStudentPage, 'olya@skillforge.com', studentPassword);
      const lockedPart = await apiRequest(webStudentPage, webStudentToken, '/courses/parts/p_web_dom_events');
      expect(lockedPart.status).toBe(403);
    } finally {
      await webStudentContext.close();
    }
  });
});
