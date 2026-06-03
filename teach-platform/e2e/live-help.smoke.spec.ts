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

const login = async (page: Page, email: string, password: string, expectedPath: RegExp) => {
  await page.goto('/login');
  await page.getByPlaceholder('Електронна пошта').fill(email);
  await page.getByPlaceholder('Пароль').fill(password);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(page).toHaveURL(expectedPath);
};

test.describe('live lesson help smoke', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('student help request appears in live lesson and teacher can resolve it', async ({ page, browser }) => {
    const helpMessage = `Smoke help ${Date.now()}: не розумію кому в об'єкті`;

    await login(page, teacherEmail, teacherPassword, /\/teacher/);
    await page.goto('/teacher/lesson/g_python_a');
    await expect(page.getByText('Python — Група А')).toBeVisible();

    const studentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();

    try {
      await login(studentPage, studentEmail, studentPassword, /\/student/);
      await studentPage.goto('/student/learn/p_python_objects');
      await expect(studentPage.getByRole('heading', { name: "Створення об'єктів" })).toBeVisible();

      await studentPage.getByTestId('open-help-modal-button').click();
      await studentPage.getByTestId('student-help-message').fill(helpMessage);
      await studentPage.getByTestId('send-help-request-button').click();
      await expect(studentPage.getByText('Запит допомоги надіслано вчителю')).toBeVisible();

      const requestCard = page.locator('.help-request').filter({ hasText: helpMessage });
      await expect(requestCard).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('.student-card--help').filter({ hasText: 'Маша' })).toBeVisible();

      await requestCard.getByTestId('teacher-help-reply').fill('Подивись між полями: там потрібна кома.');
      await requestCard.getByTestId('send-help-reply-button').click();
      await expect(page.locator('.help-request').filter({ hasText: helpMessage })).toHaveCount(0);
    } finally {
      await studentContext.close();
    }
  });
});
