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
});
