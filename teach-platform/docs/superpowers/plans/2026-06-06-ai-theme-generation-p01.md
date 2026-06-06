# AI Theme Generation P-01 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement real P-01 theme-plan generation with variant comparison, edit/accept/reject state, and saving accepted theme structure as draft course themes/parts.

**Architecture:** Add a focused `ThemePlanService` inside the prompts module to own P-01 prompt runtime, output normalization, variant status changes, and save-to-draft behavior. Keep the frontend generator route from Slice 1, but replace the shell behavior with P-01-specific controls and API calls. Preserve append-only generation logs; editing changes status and normalized output but never deletes old variants.

**Tech Stack:** NestJS, Prisma/PostgreSQL, Gemini via existing `AiService`, Vue 3 Composition API, Vue Router, Axios API client, Playwright smoke tests, TypeScript.

---

## Prerequisites

Complete Slice 1 first:

- `docs/superpowers/plans/2026-06-06-course-area-first-slice.md`

This plan assumes these Slice 1 artifacts exist:

- `GenerationSet` model;
- `GenerationLog` variant metadata fields;
- `/teacher/courses/:courseId/generate` route;
- `TeacherAiGeneratorView.vue`;
- generation set variant storage;
- seeded active prompt template named `P-01 Theme Plan`.

## Scope

In scope:

- P-01 prompt runtime from active `PromptVersion`.
- Three separate theme-plan variants by default through the existing variant foundation.
- P-01 output validation and normalization.
- Edit, reject, accept, and save-to-draft actions.
- Save accepted P-01 variant as one `Theme` and multiple `CoursePart` rows.
- No `Step` creation in this slice.
- Teacher-only API protection and smoke coverage.

Out of scope:

- P-02 part content generation.
- P-03 exercises.
- P-04 skill gates.
- P-05 repair drills.
- AI analytics charts, quality scoring, A/B prompt dashboard, and cost charts.

## File Structure

Create:

- `apps/api/src/prompts/theme-plan.types.ts` - P-01 request/output types and normalization helpers.
- `apps/api/src/prompts/theme-plan.service.ts` - P-01 generation, variant updates, accept/reject, save-to-draft.
- `apps/web/src/api/themePlan.ts` - typed frontend API functions for P-01.
- `e2e/ai-theme-generation.smoke.spec.ts` - API and UI smoke coverage.

Modify:

- `apps/api/src/prompts/prompts.module.ts` - register `ThemePlanService`.
- `apps/api/src/prompts/prompts.controller.ts` - add P-01 endpoints.
- `apps/api/prisma/seed.ts` - ensure active P-01 prompt template content is usable.
- `apps/web/src/views/TeacherAiGeneratorView.vue` - P-01 UI controls and variant actions.

## API Contract

```text
POST /prompts/theme-plan/generation-sets
POST /prompts/theme-plan/generation-sets/:setId/variants
PATCH /prompts/theme-plan/variants/:variantId
POST /prompts/theme-plan/variants/:variantId/reject
POST /prompts/theme-plan/variants/:variantId/accept
POST /prompts/theme-plan/variants/:variantId/save-draft
```

All endpoints are guarded by `JwtAuthGuard` and `TeacherGuard`.

---

### Task 1: Add P-01 API Smoke Tests

**Files:**
- Create: `e2e/ai-theme-generation.smoke.spec.ts`

- [x] **Step 1: Create the smoke spec**

Create `e2e/ai-theme-generation.smoke.spec.ts`:

```ts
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
```

- [x] **Step 2: Run the failing smoke**

Run:

```bash
npx playwright test e2e/ai-theme-generation.smoke.spec.ts
```

Expected: fail because P-01 endpoints do not exist.

- [x] **Step 3: Commit the failing test**

Run:

```bash
git add e2e/ai-theme-generation.smoke.spec.ts
git commit -m "test: cover P-01 theme generation workflow"
```

---

### Task 2: Add P-01 Types And Normalization

**Files:**
- Create: `apps/api/src/prompts/theme-plan.types.ts`

- [ ] **Step 1: Create P-01 type and normalizer file**

Create `apps/api/src/prompts/theme-plan.types.ts`:

```ts
import { StepType } from '@prisma/client';

export type ThemePlanLevel = 'beginner' | 'basic' | 'intermediate';
export type ThemePlanLayer = 'A' | 'B' | 'C';

export interface GenerateThemePlanInput {
  courseId: string;
  themeTitle: string;
  coverage: string;
  studentLevel: ThemePlanLevel;
  teacherNotes?: string;
  variantCount?: number;
  pauseMs?: number;
}

export interface ThemePlanPartOutput {
  clientId: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  newConcepts: string[];
  reviewConcepts: string[];
  requiredConcepts: string[];
  excludedConcepts: string[];
  stepPattern: StepType[];
  difficultyFocus: number[];
  layerFocus: ThemePlanLayer[];
  needsSkillGate: boolean;
}

export interface ThemePlanOutput {
  theme: {
    title: string;
    summary: string;
    targetLevel: ThemePlanLevel;
    estimatedMinutes: number;
    parts: ThemePlanPartOutput[];
  };
}

const allowedStepTypes = new Set<string>([
  StepType.EXPLANATION,
  StepType.EXAMPLE,
  StepType.PRACTICE,
  StepType.CHECKPOINT,
  StepType.SKILL_GATE,
  StepType.REPAIR
]);

const allowedLevels = new Set<string>(['beginner', 'basic', 'intermediate']);
const allowedLayers = new Set<string>(['A', 'B', 'C']);

const asString = (value: unknown, fallback: string) => {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
};

const asStringArray = (value: unknown) => {
  if (!Array.isArray(value)) return [];
  return value.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim());
};

const asMinutes = (value: unknown, fallback: number) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(90, Math.max(5, Math.round(value)));
};

const asDifficulty = (value: unknown) => {
  if (!Array.isArray(value)) return [1, 2, 3];
  const next = value
    .filter(item => typeof item === 'number')
    .map(item => Math.min(8, Math.max(1, Math.round(item))));
  return Array.from(new Set(next)).slice(0, 4);
};

const asLayers = (value: unknown) => {
  if (!Array.isArray(value)) return ['A', 'B'] as ThemePlanLayer[];
  const next = value.filter((item): item is ThemePlanLayer => typeof item === 'string' && allowedLayers.has(item));
  return next.length > 0 ? Array.from(new Set(next)) : ['A', 'B'];
};

const asStepPattern = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [StepType.EXPLANATION, StepType.EXAMPLE, StepType.PRACTICE, StepType.CHECKPOINT];
  }
  const next = value.filter((item): item is StepType => typeof item === 'string' && allowedStepTypes.has(item));
  return next.length > 0 ? next : [StepType.EXPLANATION, StepType.EXAMPLE, StepType.PRACTICE, StepType.CHECKPOINT];
};

export const fallbackThemePlan = (input: GenerateThemePlanInput, variantIndex: number): ThemePlanOutput => ({
  theme: {
    title: input.themeTitle || `Тема ${variantIndex}`,
    summary: input.coverage || 'Чернетка структури теми для перевірки вчителем.',
    targetLevel: input.studentLevel || 'basic',
    estimatedMinutes: 75,
    parts: [
      {
        clientId: `part-${variantIndex}-1`,
        title: `${input.themeTitle || 'Нова тема'}: вступ`,
        summary: 'Пояснити головну ідею, показати приклад і дати коротку практику.',
        estimatedMinutes: 20,
        newConcepts: asStringArray(input.coverage.split(',')).slice(0, 2),
        reviewConcepts: [],
        requiredConcepts: [],
        excludedConcepts: [],
        stepPattern: [StepType.EXPLANATION, StepType.EXAMPLE, StepType.PRACTICE, StepType.CHECKPOINT],
        difficultyFocus: [1, 2, 3],
        layerFocus: ['A', 'B'],
        needsSkillGate: false
      }
    ]
  }
});

export const normalizeThemePlanOutput = (
  raw: unknown,
  input: GenerateThemePlanInput,
  variantIndex: number
): ThemePlanOutput => {
  const rawObject = raw && typeof raw === 'object' ? raw as Record<string, any> : {};
  const rawTheme = rawObject.theme && typeof rawObject.theme === 'object' ? rawObject.theme as Record<string, any> : rawObject;
  const fallback = fallbackThemePlan(input, variantIndex);
  const rawParts = Array.isArray(rawTheme.parts) ? rawTheme.parts : fallback.theme.parts;
  const parts = rawParts.map((part: any, index: number): ThemePlanPartOutput => ({
    clientId: asString(part?.clientId, `part-${variantIndex}-${index + 1}`),
    title: asString(part?.title, `${input.themeTitle} - частина ${index + 1}`),
    summary: asString(part?.summary, 'Коротка навчальна частина для перевірки вчителем.'),
    estimatedMinutes: asMinutes(part?.estimatedMinutes, 20),
    newConcepts: asStringArray(part?.newConcepts),
    reviewConcepts: asStringArray(part?.reviewConcepts),
    requiredConcepts: asStringArray(part?.requiredConcepts),
    excludedConcepts: asStringArray(part?.excludedConcepts),
    stepPattern: asStepPattern(part?.stepPattern),
    difficultyFocus: asDifficulty(part?.difficultyFocus),
    layerFocus: asLayers(part?.layerFocus),
    needsSkillGate: Boolean(part?.needsSkillGate)
  }));

  return {
    theme: {
      title: asString(rawTheme.title, fallback.theme.title),
      summary: asString(rawTheme.summary, fallback.theme.summary),
      targetLevel: allowedLevels.has(rawTheme.targetLevel) ? rawTheme.targetLevel : input.studentLevel,
      estimatedMinutes: asMinutes(rawTheme.estimatedMinutes, parts.reduce((sum, part) => sum + part.estimatedMinutes, 0)),
      parts: parts.length > 0 ? parts : fallback.theme.parts
    }
  };
};
```

- [ ] **Step 2: Run API typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
```

Expected: pass with no TypeScript errors.

---

### Task 3: Add ThemePlanService

**Files:**
- Create: `apps/api/src/prompts/theme-plan.service.ts`
- Modify: `apps/api/src/prompts/prompts.module.ts`

- [ ] **Step 1: Create the service**

Create `apps/api/src/prompts/theme-plan.service.ts`:

```ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from './ai.service';
import { GenerateThemePlanInput, ThemePlanOutput, fallbackThemePlan, normalizeThemePlanOutput } from './theme-plan.types';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

@Injectable()
export class ThemePlanService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService
  ) {}

  async createGenerationSet(input: GenerateThemePlanInput) {
    await this.assertCourseExists(input.courseId);
    const variantCount = this.clampNumber(input.variantCount, 3, 1, 6);
    const pauseMs = this.clampNumber(input.pauseMs, 10000, 0, 60000);
    const version = await this.getActivePromptVersion();

    const generationSet = await this.prisma.generationSet.create({
      data: {
        scopeType: 'course',
        courseId: input.courseId,
        themeId: null,
        partId: null,
        variantCount,
        pauseMs,
        teacherComment: input.teacherNotes || null
      }
    });

    for (let index = 1; index <= variantCount; index += 1) {
      if (index > 1 && pauseMs > 0) {
        await delay(pauseMs);
      }
      await this.createThemePlanVariant(generationSet.id, version.id, input, index);
    }

    return this.getGenerationSet(generationSet.id);
  }

  async addVariant(setId: string, teacherComments: string) {
    const generationSet = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!generationSet) {
      throw new NotFoundException(`Generation set ${setId} was not found`);
    }
    if (!generationSet.courseId) {
      throw new BadRequestException('Theme-plan generation set must be scoped to a course');
    }

    const input = this.inputFromLatestLog(generationSet, teacherComments);
    const version = await this.getActivePromptVersion();
    const nextIndex = (generationSet.logs.at(-1)?.variantIndex || generationSet.logs.length) + 1;
    await this.createThemePlanVariant(generationSet.id, version.id, input, nextIndex, generationSet.logs.at(-1)?.id);

    return this.getGenerationSet(generationSet.id);
  }

  async updateVariant(variantId: string, output: ThemePlanOutput) {
    const existing = await this.findVariant(variantId);
    const input = this.parseInput(existing.inputJson);
    const normalized = normalizeThemePlanOutput(output, input, existing.variantIndex || 1);
    const updated = await this.prisma.generationLog.update({
      where: { id: variantId },
      data: {
        outputJson: JSON.stringify(normalized),
        status: 'EDITED',
        editedBeforeSave: true
      }
    });
    return this.mapVariant(updated);
  }

  async rejectVariant(variantId: string) {
    const existing = await this.findVariant(variantId);
    const updated = await this.prisma.generationLog.update({
      where: { id: existing.id },
      data: { status: 'REJECTED' }
    });
    return this.mapVariant(updated);
  }

  async acceptVariant(variantId: string) {
    const existing = await this.findVariant(variantId);
    const updated = await this.prisma.generationLog.update({
      where: { id: existing.id },
      data: {
        status: 'ACCEPTED',
        acceptedAt: new Date()
      }
    });
    return this.mapVariant(updated);
  }

  async saveAcceptedVariantAsDraft(variantId: string) {
    const existing = await this.findVariant(variantId);
    if (existing.status !== 'ACCEPTED' && existing.status !== 'SAVED_TO_DRAFT') {
      throw new BadRequestException('Only accepted variants can be saved to course drafts');
    }

    const input = this.parseInput(existing.inputJson);
    const output = this.parseOutput(existing.outputJson, input, existing.variantIndex || 1);
    const course = await this.assertCourseExists(input.courseId);

    const result = await this.prisma.$transaction(async tx => {
      const lastTheme = await tx.theme.findFirst({
        where: { courseId: course.id },
        orderBy: { order: 'desc' }
      });

      const theme = await tx.theme.create({
        data: {
          courseId: course.id,
          title: output.theme.title,
          order: (lastTheme?.order ?? 0) + 1
        }
      });

      const parts = [];
      for (let index = 0; index < output.theme.parts.length; index += 1) {
        const part = output.theme.parts[index];
        parts.push(await tx.coursePart.create({
          data: {
            themeId: theme.id,
            title: part.title,
            order: index + 1,
            stepsCount: 0
          }
        }));
      }

      return { theme, parts };
    });

    const nextOutput = {
      ...output,
      savedDraft: {
        themeId: result.theme.id,
        partIds: result.parts.map(part => part.id)
      }
    };
    await this.prisma.generationLog.update({
      where: { id: existing.id },
      data: {
        status: 'SAVED_TO_DRAFT',
        outputJson: JSON.stringify(nextOutput)
      }
    });

    return {
      themeId: result.theme.id,
      partIds: result.parts.map(part => part.id)
    };
  }

  private async createThemePlanVariant(
    generationSetId: string,
    versionId: string,
    input: GenerateThemePlanInput,
    variantIndex: number,
    parentLogId?: string
  ) {
    const resolvedPrompt = this.resolvePrompt(input, variantIndex);
    const rawOutput = await this.aiService.generateJson<unknown>(
      resolvedPrompt,
      fallbackThemePlan(input, variantIndex)
    );
    const output = normalizeThemePlanOutput(rawOutput, input, variantIndex);

    return this.prisma.generationLog.create({
      data: {
        generationSetId,
        versionId,
        variantIndex,
        parentLogId: parentLogId || null,
        inputJson: JSON.stringify({
          ...input,
          variantIndex,
          resolvedPrompt
        }),
        outputJson: JSON.stringify(output),
        model: 'gemini-2.5-flash',
        status: 'GENERATED',
        teacherComments: input.teacherNotes || null
      }
    });
  }

  private resolvePrompt(input: GenerateThemePlanInput, variantIndex: number) {
    return [
      'You are an expert Ukrainian programming teacher for teenagers.',
      'Generate P-01 theme structure as JSON only.',
      `Course id: ${input.courseId}`,
      `Theme title: ${input.themeTitle}`,
      `Coverage: ${input.coverage}`,
      `Student level: ${input.studentLevel}`,
      `Teacher notes: ${input.teacherNotes || ''}`,
      `Variant index: ${variantIndex}`,
      'Return shape: { "theme": { "title": string, "summary": string, "targetLevel": "beginner|basic|intermediate", "estimatedMinutes": number, "parts": [ { "clientId": string, "title": string, "summary": string, "estimatedMinutes": number, "newConcepts": string[], "reviewConcepts": string[], "requiredConcepts": string[], "excludedConcepts": string[], "stepPattern": string[], "difficultyFocus": number[], "layerFocus": string[], "needsSkillGate": boolean } ] } }'
    ].join('\n');
  }

  private async getGenerationSet(setId: string) {
    const generationSet = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!generationSet) {
      throw new NotFoundException(`Generation set ${setId} was not found`);
    }

    return {
      id: generationSet.id,
      variants: generationSet.logs.map(log => this.mapVariant(log))
    };
  }

  private mapVariant(log: any) {
    const input = this.parseInput(log.inputJson);
    return {
      id: log.id,
      variantIndex: log.variantIndex || 0,
      status: log.status,
      model: log.model,
      teacherComments: log.teacherComments,
      input,
      output: this.parseOutput(log.outputJson, input, log.variantIndex || 1),
      createdAt: log.createdAt
    };
  }

  private async getActivePromptVersion() {
    const version = await this.prisma.promptVersion.findFirst({
      where: { template: { name: 'P-01 Theme Plan' }, isActive: true },
      include: { template: true }
    });
    if (!version) {
      throw new NotFoundException('Active P-01 Theme Plan prompt version was not found');
    }
    return version;
  }

  private async findVariant(variantId: string) {
    const variant = await this.prisma.generationLog.findUnique({
      where: { id: variantId }
    });
    if (!variant) {
      throw new NotFoundException(`Generation variant ${variantId} was not found`);
    }
    return variant;
  }

  private parseInput(value: string): GenerateThemePlanInput {
    const parsed = JSON.parse(value);
    return {
      courseId: parsed.courseId,
      themeTitle: parsed.themeTitle,
      coverage: parsed.coverage,
      studentLevel: parsed.studentLevel,
      teacherNotes: parsed.teacherNotes,
      variantCount: parsed.variantCount,
      pauseMs: parsed.pauseMs
    };
  }

  private parseOutput(value: string, input: GenerateThemePlanInput, variantIndex: number) {
    try {
      return normalizeThemePlanOutput(JSON.parse(value), input, variantIndex);
    } catch {
      return fallbackThemePlan(input, variantIndex);
    }
  }

  private inputFromLatestLog(generationSet: any, teacherComments: string): GenerateThemePlanInput {
    const latest = generationSet.logs.at(-1);
    if (!latest) {
      return {
        courseId: generationSet.courseId,
        themeTitle: 'Нова тема',
        coverage: 'Структура теми',
        studentLevel: 'basic',
        teacherNotes: teacherComments
      };
    }

    const previous = this.parseInput(latest.inputJson);
    return {
      ...previous,
      teacherNotes: teacherComments || previous.teacherNotes
    };
  }

  private async assertCourseExists(courseId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }
    return course;
  }

  private clampNumber(value: number | undefined, fallback: number, min: number, max: number) {
    if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
  }
}
```

- [ ] **Step 2: Register the service**

In `apps/api/src/prompts/prompts.module.ts`, import and register:

```ts
import { ThemePlanService } from "./theme-plan.service";
```

Update providers and exports:

```ts
  providers: [PromptsService, AiService, ThemePlanService],
  exports: [PromptsService, AiService, ThemePlanService]
```

- [ ] **Step 3: Run API typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
```

Expected: pass after `ThemePlanService` is registered in the module. Fix import syntax before continuing.

---

### Task 4: Add P-01 Controller Endpoints

**Files:**
- Modify: `apps/api/src/prompts/prompts.controller.ts`

- [ ] **Step 1: Import ThemePlanService**

In `apps/api/src/prompts/prompts.controller.ts`, add:

```ts
import { ThemePlanService } from "./theme-plan.service";
```

Update constructor:

```ts
  constructor(
    private readonly promptsService: PromptsService,
    private readonly themePlanService: ThemePlanService
  ) {}
```

- [ ] **Step 2: Add endpoint methods**

Add these methods before `getAnalytics()`:

```ts
  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("theme-plan/generation-sets")
  createThemePlanGenerationSet(@Body() body: {
    courseId: string;
    themeTitle: string;
    coverage: string;
    studentLevel: "beginner" | "basic" | "intermediate";
    teacherNotes?: string;
    variantCount?: number;
    pauseMs?: number;
  }) {
    return this.themePlanService.createGenerationSet(body);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("theme-plan/generation-sets/:setId/variants")
  addThemePlanVariant(
    @Param("setId") setId: string,
    @Body() body: { teacherComments?: string }
  ) {
    return this.themePlanService.addVariant(setId, body.teacherComments || "");
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Patch("theme-plan/variants/:variantId")
  updateThemePlanVariant(
    @Param("variantId") variantId: string,
    @Body() body: { output: any }
  ) {
    return this.themePlanService.updateVariant(variantId, body.output);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("theme-plan/variants/:variantId/reject")
  rejectThemePlanVariant(@Param("variantId") variantId: string) {
    return this.themePlanService.rejectVariant(variantId);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("theme-plan/variants/:variantId/accept")
  acceptThemePlanVariant(@Param("variantId") variantId: string) {
    return this.themePlanService.acceptVariant(variantId);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("theme-plan/variants/:variantId/save-draft")
  saveThemePlanVariantDraft(@Param("variantId") variantId: string) {
    return this.themePlanService.saveAcceptedVariantAsDraft(variantId);
  }
```

Update the Nest imports:

```ts
import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
```

- [ ] **Step 3: Run API typecheck and smoke**

Run:

```bash
npm run typecheck --workspace apps/api
npx playwright test e2e/ai-theme-generation.smoke.spec.ts
```

Expected: typecheck passes. If the smoke fails with a missing active P-01 prompt version, continue to Task 5 and rerun the smoke after the seed update.

---

### Task 5: Seed Active P-01 Prompt Content

**Files:**
- Modify: `apps/api/prisma/seed.ts`

- [ ] **Step 1: Ensure P-01 seed exists**

In `apps/api/prisma/seed.ts`, after prompt tables are cleared and after required base course data exists, ensure this prompt template is created:

```ts
  await prisma.promptTemplate.create({
    data: {
      name: 'P-01 Theme Plan',
      description: 'Generate a teacher-reviewed course theme structure.',
      versions: {
        create: {
          version: 1,
          isActive: true,
          content: [
            'You are an expert Ukrainian programming teacher for teenagers.',
            'Generate a course theme plan as JSON only.',
            'The plan must be active, practice-oriented, and split into small parts.',
            'Use the difficulty ladder from recognize to explain.',
            'Use Layer A recognition, Layer B small edit, and Layer C build-from-memory where useful.',
            'Do not publish anything. The teacher will review the draft.'
          ].join('\\n')
        }
      }
    }
  });
```

If Slice 1 already seeded this exact template, replace the old content with the content above and keep one active version.

- [ ] **Step 2: Run seed and smoke**

Run from `apps/api`:

```bash
npx prisma db seed
```

Then from project root:

```bash
npx playwright test e2e/ai-theme-generation.smoke.spec.ts
```

Expected: seed succeeds and the API smoke passes.

- [ ] **Step 3: Commit backend P-01 implementation**

Run:

```bash
git add apps/api/src/prompts/theme-plan.types.ts apps/api/src/prompts/theme-plan.service.ts apps/api/src/prompts/prompts.module.ts apps/api/src/prompts/prompts.controller.ts apps/api/prisma/seed.ts e2e/ai-theme-generation.smoke.spec.ts
git commit -m "Add P-01 theme plan generation API"
```

---

### Task 6: Add Frontend P-01 API Module

**Files:**
- Create: `apps/web/src/api/themePlan.ts`

- [ ] **Step 1: Create typed API module**

Create `apps/web/src/api/themePlan.ts`:

```ts
import { api } from '@/api';

export interface ThemePlanPartOutput {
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

export interface ThemePlanOutput {
  theme: {
    title: string;
    summary: string;
    targetLevel: 'beginner' | 'basic' | 'intermediate';
    estimatedMinutes: number;
    parts: ThemePlanPartOutput[];
  };
}

export interface ThemePlanVariant {
  id: string;
  variantIndex: number;
  status: string;
  model: string;
  teacherComments: string | null;
  input: Record<string, unknown>;
  output: ThemePlanOutput;
  createdAt: string;
}

export interface ThemePlanSet {
  id: string;
  variants: ThemePlanVariant[];
}

export interface CreateThemePlanSetPayload {
  courseId: string;
  themeTitle: string;
  coverage: string;
  studentLevel: 'beginner' | 'basic' | 'intermediate';
  teacherNotes: string;
  variantCount: number;
  pauseMs: number;
}

export const createThemePlanSet = async (payload: CreateThemePlanSetPayload) => {
  const response = await api.post<ThemePlanSet>('/prompts/theme-plan/generation-sets', payload);
  return response.data;
};

export const addThemePlanVariant = async (setId: string, teacherComments: string) => {
  const response = await api.post<ThemePlanSet>(`/prompts/theme-plan/generation-sets/${setId}/variants`, { teacherComments });
  return response.data;
};

export const updateThemePlanVariant = async (variantId: string, output: ThemePlanOutput) => {
  const response = await api.patch<ThemePlanVariant>(`/prompts/theme-plan/variants/${variantId}`, { output });
  return response.data;
};

export const rejectThemePlanVariant = async (variantId: string) => {
  const response = await api.post<ThemePlanVariant>(`/prompts/theme-plan/variants/${variantId}/reject`);
  return response.data;
};

export const acceptThemePlanVariant = async (variantId: string) => {
  const response = await api.post<ThemePlanVariant>(`/prompts/theme-plan/variants/${variantId}/accept`);
  return response.data;
};

export const saveThemePlanVariantDraft = async (variantId: string) => {
  const response = await api.post<{ themeId: string; partIds: string[] }>(`/prompts/theme-plan/variants/${variantId}/save-draft`);
  return response.data;
};
```

- [ ] **Step 2: Run web typecheck**

Run:

```bash
npm run typecheck --workspace apps/web
```

Expected: pass because the file is not used yet and has valid imports.

---

### Task 7: Upgrade AI Generator UI For P-01

**Files:**
- Modify: `apps/web/src/views/TeacherAiGeneratorView.vue`
- Test: `e2e/ai-theme-generation.smoke.spec.ts`

- [ ] **Step 1: Add UI smoke test**

Append this test to `e2e/ai-theme-generation.smoke.spec.ts`:

```ts
test('teacher can use P-01 generator UI and save accepted structure', async ({ page }) => {
  await loginAndGetToken(page, teacherEmail, teacherPassword);
  await page.goto('/teacher/courses/c_python/generate');

  await expect(page.getByRole('heading', { name: /AI Генерація/ })).toBeVisible();
  await page.getByLabel('Назва нової теми').fill('Списки Python UI');
  await page.getByLabel('Що повинна покрити тема').fill('створення списків, індекси, append');
  await page.getByLabel('Пауза між запитами').fill('0');
  await page.getByRole('button', { name: /Згенерувати структуру/ }).click();

  await expect(page.getByTestId('theme-variant-tab-1')).toBeVisible();
  await expect(page.getByTestId('theme-variant-tab-2')).toBeVisible();
  await expect(page.getByTestId('theme-variant-tab-3')).toBeVisible();

  await page.getByTestId('theme-variant-tab-1').click();
  await expect(page.getByTestId('theme-plan-title-input')).toHaveValue(/Списки|тема|Python/i);
  await page.getByTestId('theme-plan-title-input').fill('Списки Python UI - прийнято');
  await page.getByRole('button', { name: 'Зберегти правки' }).click();
  await expect(page.getByText('Статус: EDITED')).toBeVisible();

  await page.getByRole('button', { name: 'Прийняти варіант' }).click();
  await expect(page.getByText('Статус: ACCEPTED')).toBeVisible();

  await page.getByRole('button', { name: 'Зберегти як чернетку' }).click();
  await expect(page.getByText(/Чернетку створено/)).toBeVisible();
});
```

- [ ] **Step 2: Run failing UI smoke**

Run:

```bash
npx playwright test e2e/ai-theme-generation.smoke.spec.ts -g "teacher can use P-01 generator UI"
```

Expected: fail because UI does not yet expose P-01 fields/actions.

- [ ] **Step 3: Update generator view script**

In `apps/web/src/views/TeacherAiGeneratorView.vue`, import P-01 API functions:

```ts
import {
  acceptThemePlanVariant,
  addThemePlanVariant,
  createThemePlanSet,
  rejectThemePlanVariant,
  saveThemePlanVariantDraft,
  updateThemePlanVariant,
  type ThemePlanOutput,
  type ThemePlanSet,
  type ThemePlanVariant
} from '@/api/themePlan';
```

Use this state:

```ts
const themeTitle = ref('');
const coverage = ref('');
const studentLevel = ref<'beginner' | 'basic' | 'intermediate'>('basic');
const teacherNotes = ref('');
const variantCount = ref(3);
const pauseMs = ref(10000);
const regenerationComment = ref('');
const generationSet = ref<ThemePlanSet | null>(null);
const activeVariantId = ref('');
const editableOutput = ref<ThemePlanOutput | null>(null);
const isGenerating = ref(false);
const isSaving = ref(false);
const message = ref('');
const error = ref('');
```

Add helpers:

```ts
const activeVariant = computed(() => generationSet.value?.variants.find(variant => variant.id === activeVariantId.value) || null);

const syncEditableOutput = () => {
  editableOutput.value = activeVariant.value ? JSON.parse(JSON.stringify(activeVariant.value.output)) : null;
};

const setGenerationSet = (nextSet: ThemePlanSet, preferredVariantId?: string) => {
  generationSet.value = nextSet;
  activeVariantId.value = preferredVariantId || nextSet.variants[0]?.id || '';
  syncEditableOutput();
};

const startGeneration = async () => {
  if (!scope.value.courseId) {
    error.value = 'Оберіть курс перед генерацією теми.';
    return;
  }
  isGenerating.value = true;
  error.value = '';
  message.value = '';
  try {
    const nextSet = await createThemePlanSet({
      courseId: scope.value.courseId,
      themeTitle: themeTitle.value,
      coverage: coverage.value,
      studentLevel: studentLevel.value,
      teacherNotes: teacherNotes.value,
      variantCount: variantCount.value,
      pauseMs: pauseMs.value
    });
    setGenerationSet(nextSet);
  } catch (generateError) {
    console.error(generateError);
    error.value = 'Не вдалося згенерувати структуру теми.';
  } finally {
    isGenerating.value = false;
  }
};

const selectVariant = (variant: ThemePlanVariant) => {
  activeVariantId.value = variant.id;
  syncEditableOutput();
};

const saveEdits = async () => {
  if (!activeVariant.value || !editableOutput.value) return;
  isSaving.value = true;
  try {
    const updated = await updateThemePlanVariant(activeVariant.value.id, editableOutput.value);
    const nextVariants = generationSet.value?.variants.map(variant => variant.id === updated.id ? updated : variant) || [];
    setGenerationSet({ ...generationSet.value!, variants: nextVariants }, updated.id);
    message.value = 'Правки збережено.';
  } finally {
    isSaving.value = false;
  }
};

const rejectActive = async () => {
  if (!activeVariant.value) return;
  const updated = await rejectThemePlanVariant(activeVariant.value.id);
  const nextVariants = generationSet.value?.variants.map(variant => variant.id === updated.id ? updated : variant) || [];
  setGenerationSet({ ...generationSet.value!, variants: nextVariants }, updated.id);
};

const acceptActive = async () => {
  if (!activeVariant.value) return;
  const updated = await acceptThemePlanVariant(activeVariant.value.id);
  const nextVariants = generationSet.value?.variants.map(variant => variant.id === updated.id ? updated : variant) || [];
  setGenerationSet({ ...generationSet.value!, variants: nextVariants }, updated.id);
};

const regenerateOne = async () => {
  if (!generationSet.value) return;
  isGenerating.value = true;
  try {
    const nextSet = await addThemePlanVariant(generationSet.value.id, regenerationComment.value);
    setGenerationSet(nextSet, nextSet.variants.at(-1)?.id);
    regenerationComment.value = '';
  } finally {
    isGenerating.value = false;
  }
};

const saveDraft = async () => {
  if (!activeVariant.value) return;
  const result = await saveThemePlanVariantDraft(activeVariant.value.id);
  message.value = `Чернетку створено: тема ${result.themeId}, частин ${result.partIds.length}.`;
};
```

- [ ] **Step 4: Update generator view template**

Ensure the template contains these controls and test ids:

```vue
<label class="form-label" for="theme-title">Назва нової теми</label>
<input id="theme-title" v-model="themeTitle" class="generator-input" aria-label="Назва нової теми">

<label class="form-label" for="coverage">Що повинна покрити тема</label>
<textarea id="coverage" v-model="coverage" class="generator-input" rows="4" aria-label="Що повинна покрити тема"></textarea>

<label class="form-label" for="student-level">Рівень учнів</label>
<select id="student-level" v-model="studentLevel" class="generator-input" aria-label="Рівень учнів">
  <option value="beginner">Початковий</option>
  <option value="basic">Базовий</option>
  <option value="intermediate">Середній</option>
</select>

<label class="form-label" for="variant-count">Кількість варіантів</label>
<input id="variant-count" v-model.number="variantCount" class="generator-input" type="number" min="1" max="6" aria-label="Кількість варіантів">

<label class="form-label" for="pause-ms">Пауза між запитами</label>
<input id="pause-ms" v-model.number="pauseMs" class="generator-input" type="number" min="0" max="60000" step="1000" aria-label="Пауза між запитами">

<label class="form-label" for="teacher-notes">Примітки для AI</label>
<textarea id="teacher-notes" v-model="teacherNotes" class="generator-input" rows="3" aria-label="Примітки для AI"></textarea>

<button class="btn btn-primary btn-block mt-md" type="button" :disabled="isGenerating" @click="startGeneration">
  {{ isGenerating ? 'Генерую...' : 'Згенерувати структуру' }}
</button>
```

For variants:

```vue
<button
  v-for="variant in generationSet?.variants || []"
  :key="variant.id"
  :data-testid="`theme-variant-tab-${variant.variantIndex}`"
  class="variant-tab"
  :class="{ active: activeVariantId === variant.id }"
  type="button"
  @click="selectVariant(variant)"
>
  Варіант {{ variant.variantIndex }}
</button>
```

For editable structure:

```vue
<section v-if="editableOutput && activeVariant" class="generator-card">
  <div class="variant-header">
    <h2>Структура теми</h2>
    <span class="badge badge-accent text-xs">Статус: {{ activeVariant.status }}</span>
  </div>

  <label class="form-label">Назва теми</label>
  <input data-testid="theme-plan-title-input" v-model="editableOutput.theme.title" class="generator-input">

  <label class="form-label">Короткий опис</label>
  <textarea v-model="editableOutput.theme.summary" class="generator-input" rows="3"></textarea>

  <div class="part-preview" v-for="part in editableOutput.theme.parts" :key="part.clientId">
    <input v-model="part.title" class="generator-input">
    <textarea v-model="part.summary" class="generator-input" rows="2"></textarea>
    <div class="concept-tags">
      <span v-for="concept in part.newConcepts" :key="concept" class="badge badge-accent text-xs">{{ concept }}</span>
    </div>
  </div>

  <div class="flex gap-sm mt-md">
    <button class="btn btn-secondary btn-sm" type="button" :disabled="isSaving" @click="saveEdits">Зберегти правки</button>
    <button class="btn btn-ghost btn-sm" type="button" @click="rejectActive">Відхилити</button>
    <button class="btn btn-primary btn-sm" type="button" @click="acceptActive">Прийняти варіант</button>
    <button class="btn btn-success btn-sm" type="button" @click="saveDraft">Зберегти як чернетку</button>
  </div>
</section>
```

For regeneration:

```vue
<div class="regen-box" v-if="generationSet">
  <label class="form-label" for="regen-comment">Коментар для перегенерації</label>
  <div class="regen-row">
    <input id="regen-comment" v-model="regenerationComment" class="generator-input" type="text" aria-label="Коментар для перегенерації">
    <button class="btn btn-secondary btn-sm" type="button" :disabled="isGenerating" @click="regenerateOne">
      Перегенерувати один
    </button>
  </div>
</div>
```

- [ ] **Step 5: Run checks**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/ai-theme-generation.smoke.spec.ts -g "teacher can use P-01 generator UI"
```

Expected: web typecheck passes and UI smoke passes.

- [ ] **Step 6: Commit frontend P-01 UI**

Run:

```bash
git add apps/web/src/api/themePlan.ts apps/web/src/views/TeacherAiGeneratorView.vue e2e/ai-theme-generation.smoke.spec.ts
git commit -m "Add P-01 theme generator UI"
```

---

### Task 8: Full Second-Slice Verification

**Files:**
- No production file changes expected.

- [ ] **Step 1: Run API typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
```

Expected: pass.

- [ ] **Step 2: Run web typecheck**

Run:

```bash
npm run typecheck --workspace apps/web
```

Expected: pass.

- [ ] **Step 3: Run P-01 smoke**

Run:

```bash
npx playwright test e2e/ai-theme-generation.smoke.spec.ts
```

Expected: pass.

- [ ] **Step 4: Run course area smoke**

Run:

```bash
npx playwright test e2e/teacher-course-area.smoke.spec.ts
```

Expected: pass, proving Slice 2 did not break Slice 1 routes/variant foundation.

- [ ] **Step 5: Run editor smoke**

Run:

```bash
npx playwright test e2e/teacher-courses.smoke.spec.ts
```

Expected: pass, proving saved draft theme/parts are compatible with the editor route.

- [ ] **Step 6: Run role-boundary smoke**

Run:

```bash
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
```

Expected: pass.

- [ ] **Step 7: Commit verification docs only if changed**

If you add notes to docs, commit them:

```bash
git add docs
git commit -m "Document P-01 verification"
```

If no files changed, do not create an empty commit.

---

## Self-Review Notes

Spec coverage:

- Real P-01 prompt runtime is covered by Tasks 2-5.
- Structured output normalization is covered by Task 2.
- Teacher variant comparison and edit/reject/accept actions are covered by Tasks 6-7.
- Save accepted theme structure as draft `Theme`/`CoursePart` rows is covered by Task 3 and Task 5.
- No `Step` creation is asserted in Task 1.
- Teacher-only protection is asserted in Task 1.
- UI behavior from `pages/ai-generator-v2-split.html` is implemented narrowly in Task 7.

Known boundary:

- This plan does not generate part/step content. That is Slice 3.
