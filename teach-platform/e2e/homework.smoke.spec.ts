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

test.describe('homework smoke', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('teacher can publish homework and a student can submit only their visible tasks', async ({ page }) => {
    await login(page, teacherEmail, teacherPassword, /\/teacher/);

    await page.goto('/teacher/homework?groupId=g_python_a');
    await expect(page.getByText('Групове завдання')).toBeVisible();
    await page.getByTestId('publish-homework-button').click();
    await expect(page.getByText('Домашнє завдання опубліковано.')).toBeVisible();

    await page.evaluate(() => localStorage.clear());
    await login(page, studentEmail, studentPassword, /\/student/);
    await expect(page.getByRole('heading', { name: '📝 Домашнє завдання' })).toBeVisible();

    const homeworkCard = page.getByTestId('student-homework-card').first();
    await expect(homeworkCard).toBeVisible();
    await homeworkCard.click();

    const taskPrivacy = await page.evaluate(async () => {
      const token = localStorage.getItem('skillforge-token');
      const response = await fetch('http://localhost:3000/api/homework/student/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const homeworks = await response.json();
      const tasks = JSON.parse(homeworks[0]?.tasksJson || '[]');
      return tasks.every((task: { studentId?: string }) => !task.studentId || task.studentId === 'student-masha');
    });
    expect(taskPrivacy).toBe(true);

    const answerBoxes = page.getByTestId('homework-answer-box');
    const answerCount = await answerBoxes.count();
    expect(answerCount).toBeGreaterThan(0);

    for (let index = 0; index < answerCount; index += 1) {
      await answerBoxes.nth(index).fill(`Smoke answer ${index + 1}`);
    }

    await page.getByTestId('submit-homework-button').click();
    await expect(page.getByText('Домашнє завдання відправлено.')).toBeVisible();
    await expect(page.getByText('Вже відправлено:')).toBeVisible();
  });
});
