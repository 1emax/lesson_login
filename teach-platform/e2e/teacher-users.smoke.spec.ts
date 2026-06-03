import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const apiDir = resolve(process.cwd(), 'apps/api');
const teacherEmail = process.env.E2E_TEACHER_EMAIL || 'lemaxe@gmail.com';
const teacherPassword = process.env.E2E_TEACHER_PASSWORD || 'LEmax56';

const seedDatabase = () => {
  execSync('npx prisma db seed', {
    cwd: apiDir,
    stdio: 'inherit'
  });
};

const loginTeacher = async (page: Page) => {
  await page.goto('/login');
  await page.getByPlaceholder('Електронна пошта').fill(teacherEmail);
  await page.getByPlaceholder('Пароль').fill(teacherPassword);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(page).toHaveURL(/\/teacher/);
};

test.describe('teacher users and groups smoke', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('teacher can edit an existing group assignment', async ({ page }) => {
    const groupName = `Smoke group ${Date.now()}`;

    await loginTeacher(page);
    await page.goto('/teacher/users');
    await expect(page.getByText('Учні та групи')).toBeVisible();

    const groupCard = page.locator('.group-management-card').first();
    await groupCard.scrollIntoViewIfNeeded();
    await expect(groupCard).toBeVisible();
    await groupCard.getByRole('button', { name: 'Редагувати' }).click();

    await page.getByTestId('group-name-input').fill(groupName);
    await page.getByTestId('group-course-select').selectOption('c_web');
    await page.getByTestId('save-group-button').click();
    await expect(page.getByText('Групу оновлено.')).toBeVisible();

    const updatedCard = page.locator('.group-management-card').filter({ hasText: groupName });
    await expect(updatedCard).toBeVisible();
    await expect(updatedCard).toContainText('Web Front-end');

    await page.reload();
    await expect(page.locator('.group-management-card').filter({ hasText: groupName })).toContainText('Web Front-end');
  });
});
