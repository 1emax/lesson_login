# AI Part And Exercise Generation P-02/P-03 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement P-02/P-03 generation so an accepted theme-plan part can become unpublished lesson `Step` drafts after teacher review.

**Architecture:** Add a focused `PartContentService` inside the prompts module. It owns P-02 prompt runtime, P-03 exercise generation, merged output normalization, variant state changes, and save-to-draft behavior. The frontend reuses the Slice 1/2 generator route and adds a part-content mode when `partId` is present.

**Tech Stack:** NestJS, Prisma, Vue 3 Composition API, Axios, Playwright smoke tests, Gemini via existing `AiService`.

---

## Prerequisites

Implement these plans first:

- `docs/superpowers/plans/2026-06-06-course-area-first-slice.md`
- `docs/superpowers/plans/2026-06-06-ai-theme-generation-p01.md`

Expected existing artifacts from earlier slices:

- `GenerationSet` model;
- `GenerationLog` variant metadata fields;
- `TeacherAiGeneratorView.vue`;
- route `/teacher/courses/:courseId/themes/:themeId/parts/:partId/generate`;
- active prompt template `P-02 Part Content` from Slice 1 seed or this plan's seed step.

## File Structure

Create:

- `apps/api/src/prompts/part-content.types.ts` - P-02/P-03 input/output types and normalization helpers.
- `apps/api/src/prompts/part-content.service.ts` - P-02/P-03 generation, variant status updates, and step draft save.
- `apps/web/src/api/partContent.ts` - typed frontend API functions.
- `e2e/ai-part-content.smoke.spec.ts` - API and UI smoke for part-content generation.

Modify:

- `apps/api/src/prompts/prompts.module.ts` - register `PartContentService`.
- `apps/api/src/prompts/prompts.controller.ts` - add P-02/P-03 endpoints.
- `apps/api/prisma/seed.ts` - seed active `P-02 Part Content` and `P-03 Exercise Generation` prompt versions.
- `apps/web/src/views/TeacherAiGeneratorView.vue` - part-content mode, preview, edit, accept/save actions.

## API Contract

```text
POST /prompts/part-content/generation-sets
POST /prompts/part-content/generation-sets/:setId/variants
PATCH /prompts/part-content/variants/:variantId
POST /prompts/part-content/variants/:variantId/reject
POST /prompts/part-content/variants/:variantId/accept
POST /prompts/part-content/variants/:variantId/save-draft
```

All endpoints use `JwtAuthGuard` and `TeacherGuard`.

### Task 1: Add P-02/P-03 Smoke Coverage

**Files:**
- Create: `e2e/ai-part-content.smoke.spec.ts`

- [ ] **Step 1: Create the smoke test**

Create `e2e/ai-part-content.smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test';
import { loginAs } from './utils/auth';

type ApiResult<T> = { status: number; data: T };

interface PartContentVariant {
  id: string;
  status: string;
  variantIndex: number;
  output: {
    part: {
      title: string;
      steps: Array<{
        type: string;
        title: string;
        exercise: unknown;
        checkpoint: unknown;
      }>;
    };
  };
}

interface PartContentSet {
  id: string;
  variants: PartContentVariant[];
}

const apiRequest = async <T>(page: any, token: string, path: string, options: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> => {
  return page.evaluate(async ({ token, path, options }) => {
    const response = await fetch(`http://127.0.0.1:3000/api${path}`, {
      method: options.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const text = await response.text();
    return { status: response.status, data: text ? JSON.parse(text) : null };
  }, { token, path, options });
};

test.describe('AI part content generation P-02/P-03', () => {
  test('teacher can generate, edit, accept, and save generated steps as drafts', async ({ page, browser }) => {
    const teacherToken = await loginAs(page, 'lemaxe@gmail.com', 'password123');

    const course = await apiRequest<any>(page, teacherToken, '/courses/c_python', { method: 'GET' });
    expect(course.status).toBe(200);
    const firstTheme = course.data.themes[0];
    const firstPart = firstTheme.parts[0];

    const generated = await apiRequest<PartContentSet>(page, teacherToken, '/prompts/part-content/generation-sets', {
      body: {
        courseId: 'c_python',
        themeId: firstTheme.id,
        partId: firstPart.id,
        targetLanguage: 'python',
        studentLevel: 'basic',
        teacherNotes: 'Більше коротких активних вправ.',
        variantCount: 3,
        pauseMs: 0
      }
    });

    expect(generated.status).toBe(201);
    expect(generated.data.variants).toHaveLength(3);
    expect(generated.data.variants[0].output.part.steps.length).toBeGreaterThan(2);
    expect(generated.data.variants[0].output.part.steps.some(step => step.type === 'PRACTICE')).toBe(true);

    const firstVariant = generated.data.variants[0];
    const editedOutput = {
      ...firstVariant.output,
      part: {
        ...firstVariant.output.part,
        title: `${firstVariant.output.part.title} - перевірено`
      }
    };

    const edited = await apiRequest<PartContentVariant>(page, teacherToken, `/prompts/part-content/variants/${firstVariant.id}`, {
      method: 'PATCH',
      body: { output: editedOutput }
    });
    expect(edited.status).toBe(200);
    expect(edited.data.status).toBe('EDITED');

    const accepted = await apiRequest<PartContentVariant>(page, teacherToken, `/prompts/part-content/variants/${firstVariant.id}/accept`);
    expect(accepted.status).toBe(200);
    expect(accepted.data.status).toBe('ACCEPTED');

    const saved = await apiRequest<{ stepIds: string[] }>(page, teacherToken, `/prompts/part-content/variants/${firstVariant.id}/save-draft`);
    expect(saved.status).toBe(201);
    expect(saved.data.stepIds.length).toBeGreaterThan(2);

    const part = await apiRequest<any>(page, teacherToken, `/courses/parts/${firstPart.id}`, { method: 'GET' });
    expect(part.status).toBe(200);
    const savedSteps = part.data.steps.filter((step: any) => saved.data.stepIds.includes(step.id));
    expect(savedSteps.every((step: any) => step.published === false)).toBe(true);
    expect(savedSteps.some((step: any) => step.exerciseJson)).toBe(true);

    const studentPage = await browser.newPage();
    const studentToken = await loginAs(studentPage, 'student1@example.com', 'password123');
    const denied = await apiRequest(studentPage, studentToken, '/prompts/part-content/generation-sets', {
      body: { courseId: 'c_python', themeId: firstTheme.id, partId: firstPart.id, variantCount: 3, pauseMs: 0 }
    });
    expect(denied.status).toBe(403);
    await studentPage.close();
  });
});
```

- [ ] **Step 2: Run the failing smoke**

Run:

```bash
npx playwright test e2e/ai-part-content.smoke.spec.ts
```

Expected: fail because P-02/P-03 endpoints do not exist.

### Task 2: Add P-02/P-03 Types And Normalization

**Files:**
- Create: `apps/api/src/prompts/part-content.types.ts`

- [ ] **Step 1: Create type and normalizer file**

Create `apps/api/src/prompts/part-content.types.ts`:

```ts
export type TargetLanguage = 'python' | 'javascript' | 'html' | 'css';
export type StudentLevel = 'beginner' | 'basic' | 'intermediate';
export type GeneratedStepType = 'EXPLANATION' | 'EXAMPLE' | 'PRACTICE' | 'CHECKPOINT';
export type CodeSnippetLabel = 'runnable' | 'broken-example' | 'idea-sketch' | 'workspace';
export type LayerFocus = 'A' | 'B' | 'C';
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface GeneratePartContentInput {
  courseId: string;
  themeId: string;
  partId: string;
  targetLanguage: TargetLanguage;
  studentLevel: StudentLevel;
  teacherNotes?: string;
  variantCount?: number;
  pauseMs?: number;
}

export interface GeneratedCodeSnippet {
  label: CodeSnippetLabel;
  language: TargetLanguage;
  code: string;
}

export interface GeneratedExercise {
  language: 'python' | 'javascript';
  starterCode: string;
  expectedOutput?: string;
  assertions: Array<{ type: 'includes' | 'output_includes'; value: string; message: string }>;
  hints: string[];
  solution: string;
}

export interface GeneratedCheckpoint {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface GeneratedStepDraft {
  clientId: string;
  type: GeneratedStepType;
  title: string;
  instructions: string;
  conceptTags: string[];
  difficultyLevel: DifficultyLevel;
  layer: LayerFocus | null;
  codeSnippets: GeneratedCodeSnippet[];
  exercise: GeneratedExercise | null;
  checkpoint: GeneratedCheckpoint | null;
}

export interface PartContentOutput {
  part: {
    title: string;
    summary: string;
    targetDurationMinutes: number;
    newConcepts: string[];
    reviewConcepts: string[];
    requiredConcepts: string[];
    excludedConcepts: string[];
    steps: GeneratedStepDraft[];
  };
}

const stepTypes: GeneratedStepType[] = ['EXPLANATION', 'EXAMPLE', 'PRACTICE', 'CHECKPOINT'];
const snippetLabels: CodeSnippetLabel[] = ['runnable', 'broken-example', 'idea-sketch', 'workspace'];
const languages: TargetLanguage[] = ['python', 'javascript', 'html', 'css'];

const asString = (value: unknown, fallback: string) => typeof value === 'string' && value.trim() ? value.trim() : fallback;
const asStringArray = (value: unknown) => Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim()) : [];
const clampNumber = (value: unknown, fallback: number, min: number, max: number) => {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return fallback;
  return Math.min(max, Math.max(min, Math.round(numberValue)));
};

export const fallbackPartContent = (input: GeneratePartContentInput, variantIndex: number): PartContentOutput => ({
  part: {
    title: `Частина ${variantIndex}`,
    summary: 'Коротка активна частина з поясненням, прикладом, практикою і чекпоінтом.',
    targetDurationMinutes: 25,
    newConcepts: ['основна ідея частини'],
    reviewConcepts: ['змінні'],
    requiredConcepts: [],
    excludedConcepts: [],
    steps: [
      {
        clientId: `variant-${variantIndex}-explanation`,
        type: 'EXPLANATION',
        title: 'Пояснення ідеї',
        instructions: 'Поясни нову ідею через один маленький приклад.',
        conceptTags: ['основна ідея частини'],
        difficultyLevel: 1,
        layer: null,
        codeSnippets: [],
        exercise: null,
        checkpoint: null
      },
      {
        clientId: `variant-${variantIndex}-practice`,
        type: 'PRACTICE',
        title: 'Мала практика',
        instructions: 'Зміни код так, щоб отримати очікуваний результат.',
        conceptTags: ['основна ідея частини'],
        difficultyLevel: 4,
        layer: 'B',
        codeSnippets: [{ label: 'workspace', language: input.targetLanguage, code: '# напиши код тут' }],
        exercise: {
          language: input.targetLanguage === 'python' ? 'python' : 'javascript',
          starterCode: '# напиши код тут',
          expectedOutput: 'ok',
          assertions: [{ type: 'output_includes', value: 'ok', message: 'Вивід має містити ok' }],
          hints: ['Запусти код і подивись на вивід.'],
          solution: 'print("ok")'
        },
        checkpoint: null
      },
      {
        clientId: `variant-${variantIndex}-checkpoint`,
        type: 'CHECKPOINT',
        title: 'Перевірка розуміння',
        instructions: 'Обери правильну відповідь.',
        conceptTags: ['основна ідея частини'],
        difficultyLevel: 2,
        layer: 'A',
        codeSnippets: [],
        exercise: null,
        checkpoint: {
          question: 'Що треба зробити перед наступним кроком?',
          options: ['Зрозуміти приклад', 'Пропустити практику', 'Скопіювати без запуску'],
          answer: 'Зрозуміти приклад',
          explanation: 'Спершу треба переконатися, що приклад зрозумілий.'
        }
      }
    ]
  }
});

export const normalizePartContentOutput = (
  raw: any,
  input: GeneratePartContentInput,
  variantIndex: number
): PartContentOutput => {
  const fallback = fallbackPartContent(input, variantIndex);
  const rawPart = raw?.part && typeof raw.part === 'object' ? raw.part : {};
  const rawSteps = Array.isArray(rawPart.steps) ? rawPart.steps : [];
  const steps = rawSteps.map((step: any, index: number): GeneratedStepDraft => {
    const type = stepTypes.includes(step?.type) ? step.type : fallback.part.steps[Math.min(index, fallback.part.steps.length - 1)].type;
    const checkpoint = step?.checkpoint && typeof step.checkpoint === 'object' ? step.checkpoint : null;
    const exercise = step?.exercise && typeof step.exercise === 'object' ? step.exercise : null;
    const codeSnippets = Array.isArray(step?.codeSnippets) ? step.codeSnippets.map((snippet: any) => ({
      label: snippetLabels.includes(snippet?.label) ? snippet.label : 'idea-sketch',
      language: languages.includes(snippet?.language) ? snippet.language : input.targetLanguage,
      code: asString(snippet?.code, '')
    })).filter((snippet: GeneratedCodeSnippet) => snippet.code) : [];

    return {
      clientId: asString(step?.clientId, `step-${variantIndex}-${index + 1}`),
      type,
      title: asString(step?.title, `Крок ${index + 1}`),
      instructions: asString(step?.instructions, 'Виконай маленьку активну дію.'),
      conceptTags: asStringArray(step?.conceptTags),
      difficultyLevel: clampNumber(step?.difficultyLevel, 3, 1, 8) as DifficultyLevel,
      layer: step?.layer === 'A' || step?.layer === 'B' || step?.layer === 'C' ? step.layer : null,
      codeSnippets,
      exercise: type === 'PRACTICE' ? {
        language: exercise?.language === 'python' ? 'python' : 'javascript',
        starterCode: asString(exercise?.starterCode, codeSnippets[0]?.code || ''),
        expectedOutput: asString(exercise?.expectedOutput, ''),
        assertions: Array.isArray(exercise?.assertions) ? exercise.assertions.map((assertion: any) => ({
          type: assertion?.type === 'includes' ? 'includes' : 'output_includes',
          value: asString(assertion?.value, ''),
          message: asString(assertion?.message, 'Перевір умову завдання.')
        })).filter((assertion: any) => assertion.value) : [],
        hints: asStringArray(exercise?.hints),
        solution: asString(exercise?.solution, '')
      } : null,
      checkpoint: type === 'CHECKPOINT' ? {
        question: asString(checkpoint?.question, 'Що тут важливо зрозуміти?'),
        options: asStringArray(checkpoint?.options).slice(0, 4),
        answer: asString(checkpoint?.answer, ''),
        explanation: asString(checkpoint?.explanation, '')
      } : null
    };
  });

  return {
    part: {
      title: asString(rawPart.title, fallback.part.title),
      summary: asString(rawPart.summary, fallback.part.summary),
      targetDurationMinutes: clampNumber(rawPart.targetDurationMinutes, fallback.part.targetDurationMinutes, 5, 120),
      newConcepts: asStringArray(rawPart.newConcepts),
      reviewConcepts: asStringArray(rawPart.reviewConcepts),
      requiredConcepts: asStringArray(rawPart.requiredConcepts),
      excludedConcepts: asStringArray(rawPart.excludedConcepts),
      steps: steps.length > 0 ? steps : fallback.part.steps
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

### Task 3: Add PartContentService

**Files:**
- Create: `apps/api/src/prompts/part-content.service.ts`
- Modify: `apps/api/src/prompts/prompts.module.ts`

- [ ] **Step 1: Create service with generation and save behavior**

Create `apps/api/src/prompts/part-content.service.ts` with these public methods:

```ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from './ai.service';
import { GeneratePartContentInput, PartContentOutput, fallbackPartContent, normalizePartContentOutput } from './part-content.types';

@Injectable()
export class PartContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService
  ) {}

  async createGenerationSet(input: GeneratePartContentInput) {
    await this.assertPartContext(input);
    const variantCount = this.clampNumber(input.variantCount, 3, 1, 6);
    const pauseMs = this.clampNumber(input.pauseMs, 10000, 0, 60000);
    const generationSet = await this.prisma.generationSet.create({
      data: {
        scopeType: 'part',
        courseId: input.courseId,
        themeId: input.themeId,
        partId: input.partId,
        variantCount,
        pauseMs,
        teacherComments: input.teacherNotes || ''
      }
    });

    for (let index = 1; index <= variantCount; index += 1) {
      await this.generateVariant(generationSet.id, input, index, input.teacherNotes || '');
      if (index < variantCount && pauseMs > 0) await this.sleep(pauseMs);
    }

    return this.getGenerationSet(generationSet.id);
  }

  async addVariant(setId: string, teacherComments: string) {
    const set = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!set) throw new NotFoundException(`Generation set ${setId} was not found`);
    if (set.scopeType !== 'part' || !set.courseId || !set.themeId || !set.partId) {
      throw new BadRequestException('Part-content generation set must be scoped to a course theme part');
    }

    const input = JSON.parse(set.inputJson || '{}') as GeneratePartContentInput;
    const nextIndex = (set.logs.at(-1)?.variantIndex || set.logs.length) + 1;
    await this.generateVariant(set.id, input, nextIndex, teacherComments);
    return this.getGenerationSet(set.id);
  }

  async updateVariant(variantId: string, output: PartContentOutput) {
    const existing = await this.getVariantOrThrow(variantId);
    const input = JSON.parse(existing.inputJson) as GeneratePartContentInput;
    const normalized = normalizePartContentOutput(output, input, existing.variantIndex || 1);
    return this.prisma.generationLog.update({
      where: { id: variantId },
      data: { outputJson: JSON.stringify(normalized), status: 'EDITED', editedByTeacher: true }
    }).then(log => this.mapVariant(log));
  }

  async rejectVariant(variantId: string) {
    const existing = await this.getVariantOrThrow(variantId);
    return this.prisma.generationLog.update({
      where: { id: existing.id },
      data: { status: 'REJECTED' }
    }).then(log => this.mapVariant(log));
  }

  async acceptVariant(variantId: string) {
    const existing = await this.getVariantOrThrow(variantId);
    return this.prisma.generationLog.update({
      where: { id: existing.id },
      data: { status: 'ACCEPTED' }
    }).then(log => this.mapVariant(log));
  }

  async saveAcceptedVariantAsDraft(variantId: string) {
    const variant = await this.getVariantOrThrow(variantId);
    if (variant.status === 'SAVED_TO_DRAFT') throw new ConflictException('Variant was already saved to draft steps');
    if (variant.status !== 'ACCEPTED') throw new BadRequestException('Only accepted variants can be saved');

    const input = JSON.parse(variant.inputJson) as GeneratePartContentInput;
    const output = JSON.parse(variant.outputJson) as PartContentOutput;
    const part = await this.prisma.coursePart.findUnique({ where: { id: input.partId } });
    if (!part) throw new NotFoundException(`Part ${input.partId} was not found`);
    const lastStep = await this.prisma.step.findFirst({ where: { partId: input.partId }, orderBy: { order: 'desc' } });

    const created = await this.prisma.$transaction(async tx => {
      const steps = [];
      for (const [index, step] of output.part.steps.entries()) {
        steps.push(await tx.step.create({
          data: {
            partId: input.partId,
            order: (lastStep?.order || 0) + index + 1,
            type: step.type as any,
            contentJson: JSON.stringify({
              title: step.title,
              text: step.instructions,
              conceptTags: step.conceptTags,
              difficultyLevel: step.difficultyLevel,
              layer: step.layer,
              codeSnippets: step.codeSnippets,
              question: step.checkpoint?.question,
              options: step.checkpoint?.options,
              answer: step.checkpoint?.answer
            }, null, 2),
            exerciseJson: step.exercise || step.checkpoint ? JSON.stringify({
              ...step.exercise,
              checkpoint: step.checkpoint,
              hints: step.exercise?.hints || [],
              solution: step.exercise?.solution || ''
            }, null, 2) : null,
            published: false
          }
        }));
      }

      await tx.coursePart.update({
        where: { id: input.partId },
        data: { stepsCount: await tx.step.count({ where: { partId: input.partId } }) }
      });

      await tx.generationLog.update({
        where: { id: variant.id },
        data: {
          status: 'SAVED_TO_DRAFT',
          outputJson: JSON.stringify({ ...output, savedStepIds: steps.map(step => step.id) })
        }
      });

      return steps;
    });

    return { stepIds: created.map(step => step.id), partId: input.partId };
  }

  private async generateVariant(setId: string, input: GeneratePartContentInput, variantIndex: number, teacherComments: string) {
    const partPromptVersion = await this.resolvePromptVersion('P-02 Part Content');
    const partPrompt = `${partPromptVersion.content}\n\nInput JSON:\n${JSON.stringify({ ...input, variantIndex, teacherComments }, null, 2)}`;
    const rawPart = await this.aiService.generateJson(partPrompt, fallbackPartContent(input, variantIndex));
    const partOutput = normalizePartContentOutput(rawPart, input, variantIndex);

    const exercisePromptVersion = await this.resolvePromptVersion('P-03 Exercise Generation');
    const exercisePrompt = `${exercisePromptVersion.content}\n\nPart JSON:\n${JSON.stringify(partOutput, null, 2)}`;
    const rawExercise = await this.aiService.generateJson(exercisePrompt, partOutput);
    const mergedOutput = normalizePartContentOutput(rawExercise, input, variantIndex);

    await this.prisma.generationLog.create({
      data: {
        versionId: exercisePromptVersion.id,
        generationSetId: setId,
        variantIndex,
        inputJson: JSON.stringify({ input, partOutput }),
        outputJson: JSON.stringify(mergedOutput),
        status: 'SUPPORTING_GENERATION',
        model: 'gemini-2.5-flash',
        teacherComments
      }
    });

    return this.prisma.generationLog.create({
      data: {
        versionId: partPromptVersion.id,
        generationSetId: setId,
        variantIndex,
        inputJson: JSON.stringify(input),
        outputJson: JSON.stringify(mergedOutput),
        status: 'GENERATED',
        model: 'gemini-2.5-flash',
        teacherComments
      }
    });
  }

  private async assertPartContext(input: GeneratePartContentInput) {
    const part = await this.prisma.coursePart.findUnique({ where: { id: input.partId }, include: { theme: true } });
    if (!part) throw new NotFoundException(`Part ${input.partId} was not found`);
    if (part.themeId !== input.themeId || part.theme.courseId !== input.courseId) {
      throw new BadRequestException('Part does not belong to the provided course/theme context');
    }
  }

  private async resolvePromptVersion(templateName: string) {
    const version = await this.prisma.promptVersion.findFirst({
      where: { template: { name: templateName }, isActive: true },
      include: { template: true }
    });
    if (!version) throw new NotFoundException(`Active ${templateName} prompt version was not found`);
    return version;
  }

  private async getGenerationSet(setId: string) {
    const set = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!set) throw new NotFoundException(`Generation set ${setId} was not found`);
    return { ...set, variants: set.logs.map(log => this.mapVariant(log)) };
  }

  private async getVariantOrThrow(variantId: string) {
    const variant = await this.prisma.generationLog.findUnique({ where: { id: variantId } });
    if (!variant) throw new NotFoundException(`Variant ${variantId} was not found`);
    return variant;
  }

  private mapVariant(log: any) {
    return { ...log, output: JSON.parse(log.outputJson || '{}') };
  }

  private clampNumber(value: unknown, fallback: number, min: number, max: number) {
    const numberValue = Number(value);
    if (!Number.isFinite(numberValue)) return fallback;
    return Math.min(max, Math.max(min, Math.round(numberValue)));
  }

  private sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

- [ ] **Step 2: Register service**

In `apps/api/src/prompts/prompts.module.ts`, import and register:

```ts
import { PartContentService } from './part-content.service';
```

Update providers and exports:

```ts
providers: [PromptsService, AiService, ThemePlanService, PartContentService],
exports: [PromptsService, AiService, ThemePlanService, PartContentService]
```

- [ ] **Step 3: Run API typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
```

Expected: pass after service imports match the module.

### Task 4: Add Controller Endpoints And Prompt Seeds

**Files:**
- Modify: `apps/api/src/prompts/prompts.controller.ts`
- Modify: `apps/api/prisma/seed.ts`

- [ ] **Step 1: Add controller endpoints**

In `apps/api/src/prompts/prompts.controller.ts`, import `PartContentService` and add these methods:

```ts
@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('part-content/generation-sets')
createPartContentGenerationSet(@Body() body: GeneratePartContentInput) {
  return this.partContentService.createGenerationSet(body);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('part-content/generation-sets/:setId/variants')
addPartContentVariant(@Param('setId') setId: string, @Body() body: { teacherComments?: string }) {
  return this.partContentService.addVariant(setId, body.teacherComments || '');
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Patch('part-content/variants/:variantId')
updatePartContentVariant(@Param('variantId') variantId: string, @Body() body: { output: PartContentOutput }) {
  return this.partContentService.updateVariant(variantId, body.output);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('part-content/variants/:variantId/reject')
rejectPartContentVariant(@Param('variantId') variantId: string) {
  return this.partContentService.rejectVariant(variantId);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('part-content/variants/:variantId/accept')
acceptPartContentVariant(@Param('variantId') variantId: string) {
  return this.partContentService.acceptVariant(variantId);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('part-content/variants/:variantId/save-draft')
savePartContentVariantDraft(@Param('variantId') variantId: string) {
  return this.partContentService.saveAcceptedVariantAsDraft(variantId);
}
```

Required imports:

```ts
import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { GeneratePartContentInput, PartContentOutput } from './part-content.types';
import { PartContentService } from './part-content.service';
```

- [ ] **Step 2: Seed P-02 and P-03 prompt versions**

In `apps/api/prisma/seed.ts`, ensure active templates exist:

```ts
const partContentTemplate = await prisma.promptTemplate.upsert({
  where: { name: 'P-02 Part Content' },
  update: {},
  create: { name: 'P-02 Part Content', description: 'Generate teacher-reviewed part explanations, examples, and step flow.' }
});

await prisma.promptVersion.create({
  data: {
    templateId: partContentTemplate.id,
    version: 1,
    isActive: true,
    content: [
      'Generate Ukrainian JSON for one coding course part.',
      'Return only the PartContentOutput shape.',
      'Use small active steps for teenagers.',
      'Every code snippet must use label runnable, broken-example, idea-sketch, or workspace.',
      'Do not publish content. The teacher will review first.'
    ].join('\\n')
  }
});

const exerciseTemplate = await prisma.promptTemplate.upsert({
  where: { name: 'P-03 Exercise Generation' },
  update: {},
  create: { name: 'P-03 Exercise Generation', description: 'Generate practice/checkpoint exercise checking config.' }
});

await prisma.promptVersion.create({
  data: {
    templateId: exerciseTemplate.id,
    version: 1,
    isActive: true,
    content: [
      'Generate Ukrainian JSON exercise checks for programming practice.',
      'Use includes and output_includes assertions only.',
      'Include hints and solution for teacher review.',
      'Do not create passive reading tasks.'
    ].join('\\n')
  }
});
```

- [ ] **Step 3: Run backend verification**

Run:

```bash
npx prisma db seed
npm run typecheck --workspace apps/api
npx playwright test e2e/ai-part-content.smoke.spec.ts
```

Expected: seed succeeds, typecheck passes, and smoke passes.

### Task 5: Add Frontend Part-Content API And UI Mode

**Files:**
- Create: `apps/web/src/api/partContent.ts`
- Modify: `apps/web/src/views/TeacherAiGeneratorView.vue`
- Test: `e2e/ai-part-content.smoke.spec.ts`

- [ ] **Step 1: Add frontend API module**

Create `apps/web/src/api/partContent.ts`:

```ts
import { api } from '@/api';

export interface PartContentInput {
  courseId: string;
  themeId: string;
  partId: string;
  targetLanguage: 'python' | 'javascript' | 'html' | 'css';
  studentLevel: 'beginner' | 'basic' | 'intermediate';
  teacherNotes?: string;
  variantCount?: number;
  pauseMs?: number;
}

export const createPartContentSet = (payload: PartContentInput) =>
  api.post('/prompts/part-content/generation-sets', payload);

export const addPartContentVariant = (setId: string, teacherComments: string) =>
  api.post(`/prompts/part-content/generation-sets/${setId}/variants`, { teacherComments });

export const updatePartContentVariant = (variantId: string, output: unknown) =>
  api.patch(`/prompts/part-content/variants/${variantId}`, { output });

export const rejectPartContentVariant = (variantId: string) =>
  api.post(`/prompts/part-content/variants/${variantId}/reject`);

export const acceptPartContentVariant = (variantId: string) =>
  api.post(`/prompts/part-content/variants/${variantId}/accept`);

export const savePartContentVariantDraft = (variantId: string) =>
  api.post(`/prompts/part-content/variants/${variantId}/save-draft`);
```

- [ ] **Step 2: Add UI smoke assertion**

Extend `e2e/ai-part-content.smoke.spec.ts`:

```ts
test('teacher can save part-content variant from generator UI', async ({ page }) => {
  await loginAs(page, 'lemaxe@gmail.com', 'password123');
  await page.goto('/teacher/courses/c_python/themes/t_python_basics/parts/p_python_variables_intro/generate');
  await expect(page.getByRole('heading', { name: /AI Генерація контенту/ })).toBeVisible();
  await expect(page.getByTestId('part-content-mode')).toBeVisible();
  await page.getByTestId('generator-pause-ms').fill('0');
  await page.getByTestId('generate-part-content').click();
  await expect(page.getByTestId('variant-tab-1')).toBeVisible();
  await expect(page.getByTestId('generated-step-list')).toBeVisible();
  await page.getByTestId('accept-part-content-variant').click();
  await page.getByTestId('save-part-content-draft').click();
  await expect(page.getByText('Чернетки кроків збережено')).toBeVisible();
});
```

- [ ] **Step 3: Wire `TeacherAiGeneratorView.vue`**

In `TeacherAiGeneratorView.vue`, add:

```ts
const isPartContentMode = computed(() => Boolean(route.params.partId));
const partContentSet = ref<any | null>(null);
const activePartContentVariantId = ref('');
const targetLanguage = ref<'python' | 'javascript' | 'html' | 'css'>('python');

const activePartContentVariant = computed(() => {
  return partContentSet.value?.variants.find((variant: any) => variant.id === activePartContentVariantId.value)
    || partContentSet.value?.variants[0]
    || null;
});

const generatePartContent = async () => {
  isGenerating.value = true;
  const response = await createPartContentSet({
    courseId: String(route.params.courseId),
    themeId: String(route.params.themeId),
    partId: String(route.params.partId),
    targetLanguage: targetLanguage.value,
    studentLevel: studentLevel.value,
    teacherNotes: teacherComments.value,
    variantCount: variantCount.value,
    pauseMs: pauseMs.value
  });
  partContentSet.value = response.data;
  activePartContentVariantId.value = response.data.variants[0]?.id || '';
  isGenerating.value = false;
};
```

Add template anchors used by the smoke:

```vue
<section v-if="isPartContentMode" data-testid="part-content-mode" class="aig-card">
  <h2>Контент частини</h2>
  <select v-model="targetLanguage" data-testid="target-language">
    <option value="python">Python</option>
    <option value="javascript">JavaScript</option>
    <option value="html">HTML</option>
    <option value="css">CSS</option>
  </select>
  <button data-testid="generate-part-content" class="btn btn-primary" @click="generatePartContent">
    Згенерувати контент частини
  </button>
</section>

<section v-if="activePartContentVariant" class="aig-card">
  <div class="variant-tabs">
    <button
      v-for="variant in partContentSet.variants"
      :key="variant.id"
      :data-testid="`variant-tab-${variant.variantIndex}`"
      class="variant-tab"
      @click="activePartContentVariantId = variant.id"
    >
      Варіант {{ variant.variantIndex }}
    </button>
  </div>
  <div data-testid="generated-step-list">
    <article v-for="step in activePartContentVariant.output.part.steps" :key="step.clientId" class="part-preview">
      <strong>{{ step.title }}</strong>
      <span>{{ step.type }}</span>
    </article>
  </div>
  <button data-testid="accept-part-content-variant" class="btn btn-secondary" @click="acceptPartContentVariant(activePartContentVariant.id)">
    Прийняти
  </button>
  <button data-testid="save-part-content-draft" class="btn btn-primary" @click="savePartContentVariantDraft(activePartContentVariant.id)">
    Зберегти чернетки
  </button>
</section>
```

- [ ] **Step 4: Run frontend verification**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/ai-part-content.smoke.spec.ts
```

Expected: web typecheck passes and the full P-02/P-03 smoke passes.

### Task 6: Full Slice 3 Verification

**Files:**
- Verify existing code only.

- [ ] **Step 1: Run focused checks**

Run:

```bash
npm run typecheck --workspace apps/api
npm run typecheck --workspace apps/web
npx playwright test e2e/ai-part-content.smoke.spec.ts
npx playwright test e2e/teacher-course-area.smoke.spec.ts
npx playwright test e2e/teacher-courses.smoke.spec.ts
```

Expected: all commands pass.

- [ ] **Step 2: Commit**

Run:

```bash
git add apps/api/src/prompts/part-content.types.ts apps/api/src/prompts/part-content.service.ts apps/api/src/prompts/prompts.module.ts apps/api/src/prompts/prompts.controller.ts apps/api/prisma/seed.ts apps/web/src/api/partContent.ts apps/web/src/views/TeacherAiGeneratorView.vue e2e/ai-part-content.smoke.spec.ts
git commit -m "Add P-02 P-03 part content generation"
```

## Self-Review Notes

- Spec coverage: generation, variant lifecycle, P-02/P-03 logging, draft save,
  teacher-only authorization, and student draft protection are covered.
- Type consistency: `PartContentOutput`, variant statuses, and endpoint names
  match across tests, API, and frontend snippets.
- Scope: skill gates, repair drills, analytics, and full editor redesign stay
  outside this slice.
