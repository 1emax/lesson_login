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

const apiRequest = async <T>(page: Page, token: string | null, path: string, options: { method?: string; body?: unknown } = {}) => {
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
      return { status: response.status, data: data as T };
    },
    { token, path, method: options.method || 'GET', body: options.body }
  );
};

interface ThemePlanPart {
  clientId: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  newConcepts: string[];
  reviewConcepts: string[];
  requiredConcepts: string[];
  excludedConcepts: string[];
  stepPattern: string[];
  difficultyFocus: number[];
  layerFocus: string[];
  needsSkillGate: boolean;
}

interface ThemePlanOutput {
  theme: {
    title: string;
    summary: string;
    targetLevel: string;
    estimatedMinutes: number;
    parts: ThemePlanPart[];
  };
}

interface ThemePlanVariant {
  id: string;
  variantIndex: number;
  status: string;
  output: ThemePlanOutput;
}

interface ThemePlanSet {
  id: string;
  variants: ThemePlanVariant[];
}

interface SaveDraftResponse {
  themeId: string;
  partIds: string[];
}

test.describe('AI theme generation P-01', () => {
  test.beforeAll(seedDatabase);
  test.afterAll(seedDatabase);

  test('teacher can generate, edit, reject, accept, and save a P-01 theme plan', async ({ page, browser }) => {
    const teacherToken = await loginAndGetToken(page, teacherEmail, teacherPassword);

    const generated = await apiRequest<ThemePlanSet>(page, teacherToken, '/prompts/theme-plan/generation-sets', {
      method: 'POST',
      body: {
        courseId: 'c_python',
        themeTitle: 'Списки Python',
        coverage: 'створення списків, індекси, append, перебір',
        studentLevel: 'basic',
        teacherNotes: 'Група плутає індекси',
        variantCount: 3,
        pauseMs: 0
      }
    });

    expect(generated.status).toBe(201);
    expect(generated.data.variants).toHaveLength(3);
    expect(generated.data.variants[0].output.theme.title).toBeTruthy();
    expect(generated.data.variants[0].output.theme.parts.length).toBeGreaterThan(0);
    expect(generated.data.variants[0].output.theme.parts[0].stepPattern.length).toBeGreaterThan(0);

    const firstVariantId = generated.data.variants[0].id;
    const secondVariantId = generated.data.variants[1].id;

    const edited = await apiRequest<ThemePlanVariant>(page, teacherToken, `/prompts/theme-plan/variants/${firstVariantId}`, {
      method: 'PATCH',
      body: {
        output: {
          ...generated.data.variants[0].output,
          theme: {
            ...generated.data.variants[0].output.theme,
            title: 'Списки Python - перевірено вчителем'
          }
        }
      }
    });
    expect(edited.status).toBe(200);
    expect(edited.data.status).toBe('EDITED');
    expect(edited.data.output.theme.title).toBe('Списки Python - перевірено вчителем');

    const rejected = await apiRequest<ThemePlanVariant>(page, teacherToken, `/prompts/theme-plan/variants/${secondVariantId}/reject`, {
      method: 'POST'
    });
    expect(rejected.status).toBe(201);
    expect(rejected.data.status).toBe('REJECTED');

    const accepted = await apiRequest<ThemePlanVariant>(page, teacherToken, `/prompts/theme-plan/variants/${firstVariantId}/accept`, {
      method: 'POST'
    });
    expect(accepted.status).toBe(201);
    expect(accepted.data.status).toBe('ACCEPTED');

    const saved = await apiRequest<SaveDraftResponse>(page, teacherToken, `/prompts/theme-plan/variants/${firstVariantId}/save-draft`, {
      method: 'POST'
    });
    expect(saved.status).toBe(201);
    expect(saved.data.themeId).toBeTruthy();
    expect(saved.data.partIds.length).toBeGreaterThan(0);

    const course = await apiRequest<any>(page, teacherToken, '/courses/c_python');
    expect(course.status).toBe(200);
    const createdTheme = course.data.themes.find((theme: any) => theme.id === saved.data.themeId);
    expect(createdTheme.title).toBe('Списки Python - перевірено вчителем');
    expect(createdTheme.parts.length).toBe(saved.data.partIds.length);
    expect(createdTheme.parts.every((part: any) => part.stepsCount === 0)).toBe(true);

    const studentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();
    try {
      const studentToken = await loginAndGetToken(studentPage, studentEmail, studentPassword);
      const denied = await apiRequest(studentPage, studentToken, '/prompts/theme-plan/generation-sets', {
        method: 'POST',
        body: {
          courseId: 'c_python',
          themeTitle: 'Denied',
          coverage: 'Denied',
          studentLevel: 'basic',
          variantCount: 3,
          pauseMs: 0
        }
      });
      expect(denied.status).toBe(403);
    } finally {
      await studentContext.close();
    }
  });
});
