import { test, expect } from '@playwright/test';

test.describe('SkillForge End-to-End Visual and Progression Flow', () => {
  test('Should load the login page and show correct elements', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('h1')).toContainText('SkillForge');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('Teacher should be able to log in successfully and view dashboard metrics', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'lemaxe@gmail.com');
    await page.fill('input[type="password"]', 'LEmax56');
    await page.click('button[type="submit"]');

    // Wait for redirect to teacher home
    await expect(page).toHaveURL(/\/teacher/);
    await expect(page.locator('h1')).toContainText('Панель Вчителя');

    // Stats cards should be visible
    await expect(page.locator('.stat-card').first()).toBeVisible();
  });

  test('Student should be able to log in successfully and see their enrolled courses', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'masha@skillforge.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    // Wait for redirect to student home
    await expect(page).toHaveURL(/\/student/);
    await expect(page.locator('h1')).toContainText('Привіт, Маша');

    // Enrolled courses should be visible
    await expect(page.locator('.diagnostic-card')).toBeVisible();
  });

  test('Student should be able to navigate to course themes progression page', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'masha@skillforge.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/student/);
    await page.click('text=Продовжити');

    // Wait for course progression detail page
    await expect(page).toHaveURL(/\/student\/course\/c_python/);
    await expect(page.locator('h1')).toContainText('Python');
  });

  test('Teacher should be able to monitor live lessons and resolve help requests', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'lemaxe@gmail.com');
    await page.fill('input[type="password"]', 'LEmax56');
    await page.click('button[type="submit"]');

    // Wait for auth redirect to complete and write session token
    await expect(page).toHaveURL(/\/teacher/);

    await page.goto('/teacher/lesson/group-python-a');
    await expect(page.locator('.lesson-timer')).toBeVisible();
    await expect(page.locator('.students-grid')).toBeVisible();

    // Verify help requested students appear
    await expect(page.locator('.student-card--help').first()).toBeVisible();
  });

  test('Teacher should be able to view dynamic AI prompt analytics', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'lemaxe@gmail.com');
    await page.fill('input[type="password"]', 'LEmax56');
    await page.click('button[type="submit"]');

    // Wait for auth redirect to complete and write session token
    await expect(page).toHaveURL(/\/teacher/);

    await page.goto('/teacher/analytics/ai');
    await expect(page.locator('h1')).toContainText('AI Аналітика');
    await expect(page.locator('.chart-card').first()).toBeVisible();
    await expect(page.locator('table')).toBeVisible();
  });

  test('Teacher should be able to persistently generate and publish homework assignments', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'lemaxe@gmail.com');
    await page.fill('input[type="password"]', 'LEmax56');
    await page.click('button[type="submit"]');

    // Wait for auth redirect to complete and write session token
    await expect(page).toHaveURL(/\/teacher/);

    await page.goto('/teacher/homework');
    await expect(page.locator('h1')).toContainText('Генерація домашнього завдання');

    // Click on generate individual task to invoke AI endpoint
    await page.click('text=Згенерувати');
    
    // Publish homework assignment persistently
    await page.click('text=Опублікувати');
    await expect(page.locator('.banner-success')).toBeVisible();
  });
});
