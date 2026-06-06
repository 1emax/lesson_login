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

test.describe('teacher course editor smoke', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('teacher can edit a step with guided fields and see the saved JSON', async ({ page }) => {
    const marker = `Smoke constructor save ${Date.now()}`;
    const themeTitle = `Smoke theme ${Date.now()}`;
    const partTitle = `Smoke part ${Date.now()}`;

    await loginTeacher(page);
    await page.goto('/teacher/courses/c_python/edit');

    await expect(page.getByTestId('guided-mode-tab')).toBeVisible();
    await expect(page.getByText('Контент кроку')).toBeVisible();
    await expect(page.getByText('Практика')).toBeVisible();

    await page.getByTestId('new-theme-title').fill(themeTitle);
    await page.getByTestId('create-theme-button').click();
    await expect(page.getByText('Тему створено.')).toBeVisible();
    await expect(page.getByText(themeTitle)).toBeVisible();

    const createdTheme = page.locator('.theme-block').filter({ hasText: themeTitle });
    await createdTheme.getByPlaceholder('Нова частина').fill(partTitle);
    await createdTheme.getByRole('button', { name: 'Додати' }).click();
    await expect(page.getByText('Частину створено.')).toBeVisible();
    await expect(page.getByRole('button', { name: new RegExp(partTitle) })).toBeVisible();

    await page.getByTestId('create-step-button').click();
    await expect(page.getByText('Крок створено.')).toBeVisible();
    await expect(page.getByTestId('step-text-input')).toHaveValue('Новий крок');

    await page.getByTestId('step-text-input').fill(marker);
    await page.getByTestId('step-starter-code-input').fill('const smoke = true;\nconsole.log(smoke);');
    await page.getByTestId('save-step-button').click();
    await expect(page.getByText('Крок збережено.')).toBeVisible();

    await page.getByTestId('json-mode-tab').click();
    await expect(page.getByTestId('content-json-input')).toHaveValue(new RegExp(marker));
    await expect(page.getByTestId('exercise-json-input')).toHaveValue(/const smoke = true;/);

    await page.reload();
    await page.getByRole('button', { name: new RegExp(partTitle) }).click();
    await expect(page.getByTestId('step-text-input')).toHaveValue(marker);
    await expect(page.getByTestId('step-starter-code-input')).toHaveValue('const smoke = true;\nconsole.log(smoke);');
  });
});
