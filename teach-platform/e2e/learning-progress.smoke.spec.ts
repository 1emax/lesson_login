import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const apiDir = resolve(process.cwd(), 'apps/api');
const studentEmail = process.env.E2E_STUDENT_EMAIL || 'masha@skillforge.com';
const studentPassword = process.env.E2E_STUDENT_PASSWORD || 'password123';

const seedDatabase = () => {
  execSync('npx prisma db seed', {
    cwd: apiDir,
    stdio: 'inherit'
  });
};

const loginStudent = async (page: Page) => {
  await page.goto('/login');
  await page.getByPlaceholder('Електронна пошта').fill(studentEmail);
  await page.getByPlaceholder('Пароль').fill(studentPassword);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(page).toHaveURL(/\/student/);
};

test.describe('learning progress smoke', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('student can run a lesson step and save progress with their own identity', async ({ page }) => {
    await loginStudent(page);
    await page.goto('/student/learn/p_python_objects');

    await expect(page.getByRole('heading', { name: "Створення об'єктів" })).toBeVisible();
    await expect(page.getByText('Крок 1 з 5')).toBeVisible();

    await page.getByRole('button', { name: /Запустити/ }).click();
    await expect(page.getByText('Барсік')).toBeVisible();

    await page.getByRole('button', { name: /Наступний крок/ }).click();
    await expect(page.getByText('Крок 2 з 5')).toBeVisible();

    const progress = await page.evaluate(async () => {
      const token = localStorage.getItem('skillforge-token');
      const response = await fetch('http://localhost:3000/api/courses/c_python/progress/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.json();
    });

    expect(progress.p_python_objects).toBe('in_progress');
  });
});
