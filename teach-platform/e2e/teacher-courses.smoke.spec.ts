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

    await loginTeacher(page);
    await page.goto('/teacher/courses');

    await expect(page.getByTestId('guided-mode-tab')).toBeVisible();
    await expect(page.getByText('Контент кроку')).toBeVisible();
    await expect(page.getByText('Практика')).toBeVisible();

    await page.getByTestId('step-text-input').fill(marker);
    await page.getByTestId('step-starter-code-input').fill('const smoke = true;\nconsole.log(smoke);');
    await page.getByTestId('save-step-button').click();
    await expect(page.getByText('Крок збережено.')).toBeVisible();

    await page.getByTestId('json-mode-tab').click();
    await expect(page.getByTestId('content-json-input')).toHaveValue(new RegExp(marker));
    await expect(page.getByTestId('exercise-json-input')).toHaveValue(/const smoke = true;/);

    await page.reload();
    await expect(page.getByTestId('step-text-input')).toHaveValue(marker);
    await expect(page.getByTestId('step-starter-code-input')).toHaveValue('const smoke = true;\nconsole.log(smoke);');
  });
});
