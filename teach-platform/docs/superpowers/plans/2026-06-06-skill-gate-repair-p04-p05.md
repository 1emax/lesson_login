# Skill Gate And Repair Generation P-04/P-05 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement generated skill gates and repair assignments so failed prerequisite checks route students through targeted confidence practice and then back to the original lesson flow.

**Architecture:** Reuse `StepType.SKILL_GATE` and `StepType.REPAIR` for teacher-reviewed content. Add `RepairAssignment` for student-specific routing. Generation lives in the prompts module; student repair read/submit behavior lives in a small repair module and integrates with `CoursesService.submitStep`.

**Tech Stack:** NestJS, Prisma, Vue 3 Composition API, Playwright smoke tests, existing sandbox/checking pipeline, Gemini via existing `AiService`.

---

## Prerequisites

Implement these plans first:

- `docs/superpowers/plans/2026-06-06-ai-theme-generation-p01.md`
- `docs/superpowers/plans/2026-06-06-ai-part-exercise-generation-p02-p03.md`
- `docs/superpowers/plans/2026-06-06-course-editor-upgrade.md`

Expected existing artifacts:

- generated concept tags in part/step content;
- generated practice/checkpoint exercise shapes;
- course editor can review and publish draft steps;
- active prompt templates `P-04 Skill Gate` and `P-05 Repair Drill`.

## File Structure

Create:

- `apps/api/src/prompts/skill-gate.types.ts` - P-04/P-05 output types and normalization.
- `apps/api/src/prompts/skill-gate.service.ts` - gate/repair generation and draft save.
- `apps/api/src/repair/repair.module.ts` - repair feature module.
- `apps/api/src/repair/repair.controller.ts` - student repair endpoints.
- `apps/api/src/repair/repair.service.ts` - assignment read/submit rules.
- `apps/web/src/api/repair.ts` - student repair API calls.
- `apps/web/src/components/learning/SkillGateStep.vue` - gate renderer.
- `apps/web/src/components/learning/RepairPracticePanel.vue` - repair renderer.
- `e2e/skill-gate-repair.smoke.spec.ts` - full gate failure/repair flow.

Modify:

- `apps/api/prisma/schema.prisma` - add `RepairAssignment`.
- `apps/api/src/app.module.ts` - register repair module.
- `apps/api/src/courses/courses.service.ts` - score skill-gate submissions and create assignments.
- `apps/api/src/prompts/prompts.controller.ts` - add P-04/P-05 generation endpoints.
- `apps/api/src/prompts/prompts.module.ts` - register `SkillGateService`.
- `apps/api/prisma/seed.ts` - seed P-04/P-05 prompt templates.
- `apps/web/src/views/LearningView.vue` - render gate and repair states.
- `apps/web/src/views/TeacherAiGeneratorView.vue` - gate/repair generation modes.

## API Contract

Teacher-only:

```text
POST /prompts/skill-gates/generation-sets
POST /prompts/skill-gates/variants/:variantId/accept
POST /prompts/skill-gates/variants/:variantId/save-draft
POST /prompts/repair-drills/generation-sets
POST /prompts/repair-drills/variants/:variantId/accept
POST /prompts/repair-drills/variants/:variantId/save-draft
```

Student-owned:

```text
GET /repair/assignments/active
GET /repair/assignments/:assignmentId
POST /repair/assignments/:assignmentId/submit
```

### Task 1: Add End-To-End Smoke

**Files:**
- Create: `e2e/skill-gate-repair.smoke.spec.ts`

- [ ] **Step 1: Create smoke test**

Create `e2e/skill-gate-repair.smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test';
import { loginAs } from './utils/auth';

const apiRequest = async <T>(page: any, token: string, path: string, options: { method?: string; body?: unknown } = {}) => {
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
    return { status: response.status, data: text ? JSON.parse(text) : null as T };
  }, { token, path, options });
};

test.describe('skill gate and repair flow', () => {
  test('failed gate creates repair assignment and repair completion returns student to lesson', async ({ page, browser }) => {
    const teacherToken = await loginAs(page, 'lemaxe@gmail.com', 'password123');
    const course = await apiRequest<any>(page, teacherToken, '/courses/c_python', { method: 'GET' });
    const firstTheme = course.data.themes[0];
    const firstPart = firstTheme.parts[0];

    const gateSet = await apiRequest<any>(page, teacherToken, '/prompts/skill-gates/generation-sets', {
      body: { courseId: 'c_python', partId: firstPart.id, requiredConcepts: ['змінні'], variantCount: 3, pauseMs: 0 }
    });
    expect(gateSet.status).toBe(201);

    const gateVariantId = gateSet.data.variants[0].id;
    await apiRequest(page, teacherToken, `/prompts/skill-gates/variants/${gateVariantId}/accept`);
    const savedGate = await apiRequest<{ stepId: string }>(page, teacherToken, `/prompts/skill-gates/variants/${gateVariantId}/save-draft`);
    expect(savedGate.status).toBe(201);

    const repairSet = await apiRequest<any>(page, teacherToken, '/prompts/repair-drills/generation-sets', {
      body: { courseId: 'c_python', partId: firstPart.id, sourceGateStepId: savedGate.data.stepId, concepts: ['змінні'], variantCount: 3, pauseMs: 0 }
    });
    const repairVariantId = repairSet.data.variants[0].id;
    await apiRequest(page, teacherToken, `/prompts/repair-drills/variants/${repairVariantId}/accept`);
    const savedRepair = await apiRequest<{ stepId: string }>(page, teacherToken, `/prompts/repair-drills/variants/${repairVariantId}/save-draft`);
    expect(savedRepair.status).toBe(201);

    await apiRequest(page, teacherToken, `/courses/steps/${savedGate.data.stepId}`, {
      method: 'PATCH',
      body: { published: true }
    });

    const studentPage = await browser.newPage();
    const studentToken = await loginAs(studentPage, 'student1@example.com', 'password123');
    const failedGate = await apiRequest<any>(studentPage, studentToken, `/courses/${firstPart.id}/steps/${savedGate.data.stepId}/submit`, {
      body: { selectedAnswers: ['wrong', 'wrong', 'wrong'] }
    });

    expect(failedGate.status).toBe(201);
    expect(failedGate.data.needsRepair).toBe(true);
    expect(failedGate.data.repairAssignmentId).toBeTruthy();

    const assignment = await apiRequest<any>(studentPage, studentToken, `/repair/assignments/${failedGate.data.repairAssignmentId}`, { method: 'GET' });
    expect(assignment.status).toBe(200);
    expect(assignment.data.repair.title).toBeTruthy();

    const completed = await apiRequest<any>(studentPage, studentToken, `/repair/assignments/${failedGate.data.repairAssignmentId}/submit`, {
      body: { answers: assignment.data.repair.drills.map((drill: any) => drill.answer || drill.solution || '') }
    });
    expect(completed.status).toBe(201);
    expect(completed.data.status).toBe('COMPLETED');
    expect(completed.data.returnPartId).toBe(firstPart.id);
    await studentPage.close();
  });
});
```

- [ ] **Step 2: Run failing smoke**

Run:

```bash
npx playwright test e2e/skill-gate-repair.smoke.spec.ts
```

Expected: fail because P-04/P-05 and repair assignment endpoints do not exist.

### Task 2: Add RepairAssignment Schema

**Files:**
- Modify: `apps/api/prisma/schema.prisma`

- [ ] **Step 1: Add model and relations**

In `schema.prisma`, add `RepairAssignment` and Step relations:

```prisma
model Step {
  id           String   @id @default(uuid())
  partId       String
  order        Int
  type         StepType @default(EXPLANATION)
  contentJson  String
  exerciseJson String?
  published    Boolean  @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  part        CoursePart     @relation(fields: [partId], references: [id], onDelete: Cascade)
  progress    StepProgress[]
  submissions Submission[]
  repairAssignmentsAsGate   RepairAssignment[] @relation("RepairSourceGate")
  repairAssignmentsAsRepair RepairAssignment[] @relation("RepairStep")
}

model RepairAssignment {
  id               String   @id @default(uuid())
  userId           String
  sourceGateStepId String
  repairStepId     String
  status           String   @default("ASSIGNED")
  attempts         Int      @default(0)
  score            Int      @default(0)
  total            Int      @default(0)
  resultJson       String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  user           User @relation(fields: [userId], references: [id], onDelete: Cascade)
  sourceGateStep Step @relation("RepairSourceGate", fields: [sourceGateStepId], references: [id], onDelete: Cascade)
  repairStep     Step @relation("RepairStep", fields: [repairStepId], references: [id], onDelete: Cascade)

  @@index([userId, status])
  @@unique([userId, sourceGateStepId, status])
}
```

Add to `User`:

```prisma
repairAssignments RepairAssignment[]
```

- [ ] **Step 2: Push schema**

Run:

```bash
npm exec --workspace apps/api -- prisma db push --schema prisma/schema.prisma
npm run typecheck --workspace apps/api
```

Expected: schema push succeeds and API typecheck passes after Prisma client generation.

### Task 3: Add P-04/P-05 Types And Service

**Files:**
- Create: `apps/api/src/prompts/skill-gate.types.ts`
- Create: `apps/api/src/prompts/skill-gate.service.ts`
- Modify: `apps/api/src/prompts/prompts.module.ts`

- [ ] **Step 1: Create types**

Create `apps/api/src/prompts/skill-gate.types.ts`:

```ts
export interface GenerateSkillGateInput {
  courseId: string;
  partId: string;
  targetStepId?: string;
  requiredConcepts: string[];
  teacherNotes?: string;
  variantCount?: number;
  pauseMs?: number;
}

export interface SkillGateOutput {
  gate: {
    title: string;
    targetStepId?: string;
    requiredConcepts: string[];
    passThreshold: number;
    tasks: Array<{
      clientId: string;
      concept: string;
      difficultyLevel: 1 | 2 | 3 | 4;
      layer: 'A' | 'B';
      question: string;
      code?: string;
      options: string[];
      answer: string;
      explanation: string;
    }>;
  };
}

export interface GenerateRepairDrillInput {
  courseId: string;
  partId: string;
  sourceGateStepId: string;
  concepts: string[];
  teacherNotes?: string;
  variantCount?: number;
  pauseMs?: number;
}

export interface RepairDrillOutput {
  repair: {
    title: string;
    framing: string;
    concepts: string[];
    drills: Array<{
      clientId: string;
      concept: string;
      type: 'recognize' | 'predict' | 'complete' | 'repair';
      question: string;
      code?: string;
      options?: string[];
      answer?: string;
      starterCode?: string;
      expectedOutput?: string;
      hints: string[];
      solution: string;
    }>;
    returnStepId?: string;
  };
}
```

- [ ] **Step 2: Create service**

Create `apps/api/src/prompts/skill-gate.service.ts`:

```ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { StepType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from './ai.service';
import { GenerateRepairDrillInput, GenerateSkillGateInput, RepairDrillOutput, SkillGateOutput } from './skill-gate.types';

@Injectable()
export class SkillGateService {
  constructor(private readonly prisma: PrismaService, private readonly aiService: AiService) {}

  async createSkillGateGenerationSet(input: GenerateSkillGateInput) {
    await this.assertPartInCourse(input.courseId, input.partId);
    const variantCount = this.clampNumber(input.variantCount, 3, 1, 6);
    const pauseMs = this.clampNumber(input.pauseMs, 10000, 0, 60000);
    const generationSet = await this.prisma.generationSet.create({
      data: {
        scopeType: 'skill_gate',
        courseId: input.courseId,
        partId: input.partId,
        variantCount,
        pauseMs,
        teacherComments: input.teacherNotes || '',
        inputJson: JSON.stringify(input)
      }
    });

    for (let index = 1; index <= variantCount; index += 1) {
      await this.createVariant(generationSet.id, 'P-04 Skill Gate', input, this.fallbackGate(input, index), index);
      if (index < variantCount && pauseMs > 0) await this.sleep(pauseMs);
    }

    return this.getGenerationSet(generationSet.id);
  }

  async acceptSkillGateVariant(variantId: string) {
    return this.setVariantStatus(variantId, 'ACCEPTED');
  }

  async saveSkillGateDraft(variantId: string) {
    const variant = await this.getVariantOrThrow(variantId);
    if (variant.status === 'SAVED_TO_DRAFT') throw new ConflictException('Skill gate variant is already saved');
    if (variant.status !== 'ACCEPTED') throw new BadRequestException('Only accepted skill gate variants can be saved');
    const input = JSON.parse(variant.inputJson) as GenerateSkillGateInput;
    const output = JSON.parse(variant.outputJson) as SkillGateOutput;
    const firstStep = await this.prisma.step.findFirst({ where: { partId: input.partId }, orderBy: { order: 'asc' } });
    const order = firstStep ? firstStep.order : 1;
    const created = await this.prisma.$transaction(async tx => {
      await tx.step.updateMany({ where: { partId: input.partId, order: { gte: order } }, data: { order: { increment: 1 } } });
      const step = await tx.step.create({
        data: {
          partId: input.partId,
          order,
          type: StepType.SKILL_GATE,
          contentJson: JSON.stringify(output.gate, null, 2),
          exerciseJson: JSON.stringify({ passThreshold: output.gate.passThreshold, tasks: output.gate.tasks }, null, 2),
          published: false
        }
      });
      await tx.generationLog.update({
        where: { id: variant.id },
        data: { status: 'SAVED_TO_DRAFT', outputJson: JSON.stringify({ ...output, savedStepId: step.id }) }
      });
      return step;
    });
    return { stepId: created.id };
  }

  async createRepairGenerationSet(input: GenerateRepairDrillInput) {
    await this.assertPartInCourse(input.courseId, input.partId);
    const variantCount = this.clampNumber(input.variantCount, 3, 1, 6);
    const pauseMs = this.clampNumber(input.pauseMs, 10000, 0, 60000);
    const generationSet = await this.prisma.generationSet.create({
      data: {
        scopeType: 'repair_drill',
        courseId: input.courseId,
        partId: input.partId,
        variantCount,
        pauseMs,
        teacherComments: input.teacherNotes || '',
        inputJson: JSON.stringify(input)
      }
    });

    for (let index = 1; index <= variantCount; index += 1) {
      await this.createVariant(generationSet.id, 'P-05 Repair Drill', input, this.fallbackRepair(input, index), index);
      if (index < variantCount && pauseMs > 0) await this.sleep(pauseMs);
    }

    return this.getGenerationSet(generationSet.id);
  }

  async acceptRepairVariant(variantId: string) {
    return this.setVariantStatus(variantId, 'ACCEPTED');
  }

  async saveRepairDraft(variantId: string) {
    const variant = await this.getVariantOrThrow(variantId);
    if (variant.status === 'SAVED_TO_DRAFT') throw new ConflictException('Repair variant is already saved');
    if (variant.status !== 'ACCEPTED') throw new BadRequestException('Only accepted repair variants can be saved');
    const input = JSON.parse(variant.inputJson) as GenerateRepairDrillInput;
    const output = JSON.parse(variant.outputJson) as RepairDrillOutput;
    const lastStep = await this.prisma.step.findFirst({ where: { partId: input.partId }, orderBy: { order: 'desc' } });
    const created = await this.prisma.$transaction(async tx => {
      const step = await tx.step.create({
        data: {
          partId: input.partId,
          order: (lastStep?.order || 0) + 1,
          type: StepType.REPAIR,
          contentJson: JSON.stringify(output.repair, null, 2),
          exerciseJson: JSON.stringify({ drills: output.repair.drills }, null, 2),
          published: false
        }
      });
      await tx.coursePart.update({
        where: { id: input.partId },
        data: { stepsCount: await tx.step.count({ where: { partId: input.partId } }) }
      });
      await tx.generationLog.update({
        where: { id: variant.id },
        data: { status: 'SAVED_TO_DRAFT', outputJson: JSON.stringify({ ...output, savedStepId: step.id }) }
      });
      return step;
    });
    return { stepId: created.id };
  }

  private async createVariant(setId: string, templateName: string, input: unknown, fallback: unknown, variantIndex: number) {
    const promptVersion = await this.resolvePromptVersion(templateName);
    const prompt = `${promptVersion.content}\n\nInput JSON:\n${JSON.stringify({ input, variantIndex }, null, 2)}`;
    const output = await this.aiService.generateJson(prompt, fallback);
    return this.prisma.generationLog.create({
      data: {
        versionId: promptVersion.id,
        generationSetId: setId,
        variantIndex,
        inputJson: JSON.stringify(input),
        outputJson: JSON.stringify(output),
        status: 'GENERATED',
        model: 'gemini-2.5-flash'
      }
    });
  }

  private async setVariantStatus(variantId: string, status: string) {
    const variant = await this.getVariantOrThrow(variantId);
    return this.prisma.generationLog.update({
      where: { id: variant.id },
      data: { status }
    }).then(log => this.mapVariant(log));
  }

  private async assertPartInCourse(courseId: string, partId: string) {
    const part = await this.prisma.coursePart.findUnique({ where: { id: partId }, include: { theme: true } });
    if (!part) throw new NotFoundException(`Part ${partId} was not found`);
    if (part.theme.courseId !== courseId) throw new BadRequestException('Part does not belong to the selected course');
  }

  private async resolvePromptVersion(templateName: string) {
    const version = await this.prisma.promptVersion.findFirst({
      where: { template: { name: templateName }, isActive: true }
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

  private fallbackGate(input: GenerateSkillGateInput, variantIndex: number): SkillGateOutput {
    const concept = input.requiredConcepts[0] || 'основа';
    return {
      gate: {
        title: `Skill Gate ${variantIndex}: ${concept}`,
        targetStepId: input.targetStepId,
        requiredConcepts: input.requiredConcepts,
        passThreshold: 2,
        tasks: [
          {
            clientId: `gate-${variantIndex}-1`,
            concept,
            difficultyLevel: 1,
            layer: 'A',
            question: `Що найкраще описує концепт "${concept}"?`,
            options: [concept, 'випадкова дія', 'назва файлу'],
            answer: concept,
            explanation: 'Це базовий концепт перед наступним кроком.'
          },
          {
            clientId: `gate-${variantIndex}-2`,
            concept,
            difficultyLevel: 2,
            layer: 'B',
            question: 'Що треба зробити перед запуском коду?',
            options: ['Прочитати умову', 'Закрити редактор', 'Пропустити приклад'],
            answer: 'Прочитати умову',
            explanation: 'Перед запуском треба зрозуміти очікувану дію.'
          }
        ]
      }
    };
  }

  private fallbackRepair(input: GenerateRepairDrillInput, variantIndex: number): RepairDrillOutput {
    const concept = input.concepts[0] || 'основа';
    return {
      repair: {
        title: `Додаткова практика ${variantIndex}: ${concept}`,
        framing: 'Коротко закріпимо основу, щоб далі було легше.',
        concepts: input.concepts,
        returnStepId: input.sourceGateStepId,
        drills: [
          {
            clientId: `repair-${variantIndex}-1`,
            concept,
            type: 'recognize',
            question: `Обери правильний приклад для "${concept}".`,
            options: ['правильний приклад', 'зайвий приклад'],
            answer: 'правильний приклад',
            hints: ['Згадай приклад перед gate.'],
            solution: 'правильний приклад'
          }
        ]
      }
    };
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

- [ ] **Step 3: Register service**

In `apps/api/src/prompts/prompts.module.ts`:

```ts
import { SkillGateService } from './skill-gate.service';
```

Add `SkillGateService` to providers and exports.

- [ ] **Step 4: Run API typecheck**

Run:

```bash
npm run typecheck --workspace apps/api
```

Expected: pass after imports match the concrete service code above.

### Task 4: Add Controllers And Prompt Seeds

**Files:**
- Modify: `apps/api/src/prompts/prompts.controller.ts`
- Modify: `apps/api/prisma/seed.ts`

- [ ] **Step 1: Add controller endpoints**

Add:

```ts
@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('skill-gates/generation-sets')
createSkillGateGenerationSet(@Body() body: GenerateSkillGateInput) {
  return this.skillGateService.createSkillGateGenerationSet(body);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('skill-gates/variants/:variantId/accept')
acceptSkillGateVariant(@Param('variantId') variantId: string) {
  return this.skillGateService.acceptSkillGateVariant(variantId);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('skill-gates/variants/:variantId/save-draft')
saveSkillGateDraft(@Param('variantId') variantId: string) {
  return this.skillGateService.saveSkillGateDraft(variantId);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('repair-drills/generation-sets')
createRepairGenerationSet(@Body() body: GenerateRepairDrillInput) {
  return this.skillGateService.createRepairGenerationSet(body);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('repair-drills/variants/:variantId/accept')
acceptRepairVariant(@Param('variantId') variantId: string) {
  return this.skillGateService.acceptRepairVariant(variantId);
}

@UseGuards(JwtAuthGuard, TeacherGuard)
@Post('repair-drills/variants/:variantId/save-draft')
saveRepairDraft(@Param('variantId') variantId: string) {
  return this.skillGateService.saveRepairDraft(variantId);
}
```

- [ ] **Step 2: Seed prompts**

In `apps/api/prisma/seed.ts`, add or reuse this helper:

```ts
const seedPrompt = async (name: string, content: string) => {
  const template = await prisma.promptTemplate.upsert({
    where: { name },
    update: {},
    create: { name, description: content.slice(0, 120) }
  });

  await prisma.promptVersion.create({
    data: {
      templateId: template.id,
      version: 1,
      isActive: true,
      content
    }
  });
};
```

Then seed:

```ts
await seedPrompt('P-04 Skill Gate', 'Generate 3-5 tiny prerequisite checks before a coding step. Return only SkillGateOutput JSON.');
await seedPrompt('P-05 Repair Drill', 'Generate short confidence repair drills for failed prerequisite concepts. Return only RepairDrillOutput JSON.');
```

- [ ] **Step 3: Run backend generation smoke**

Run:

```bash
npm exec --workspace apps/api -- prisma db seed
npm run typecheck --workspace apps/api
npx playwright test e2e/skill-gate-repair.smoke.spec.ts
```

Expected: smoke still fails only at student repair assignment behavior because generation endpoints now exist.

### Task 5: Add Repair Module And Gate Submission Behavior

**Files:**
- Create: `apps/api/src/repair/repair.module.ts`
- Create: `apps/api/src/repair/repair.controller.ts`
- Create: `apps/api/src/repair/repair.service.ts`
- Modify: `apps/api/src/app.module.ts`
- Modify: `apps/api/src/courses/courses.service.ts`

- [ ] **Step 1: Create `RepairService`**

Create `apps/api/src/repair/repair.service.ts`:

```ts
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RepairService {
  constructor(private readonly prisma: PrismaService) {}

  async createAssignment(userId: string, sourceGateStepId: string, repairStepId: string, score: number, total: number, result: unknown) {
    return this.prisma.repairAssignment.upsert({
      where: { userId_sourceGateStepId_status: { userId, sourceGateStepId, status: 'ASSIGNED' } },
      update: { attempts: { increment: 1 }, score, total, resultJson: JSON.stringify(result), status: 'ASSIGNED' },
      create: { userId, sourceGateStepId, repairStepId, attempts: 1, score, total, resultJson: JSON.stringify(result) }
    });
  }

  async getActiveAssignments(userId: string) {
    return this.prisma.repairAssignment.findMany({
      where: { userId, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } },
      include: { repairStep: true, sourceGateStep: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getAssignment(userId: string, assignmentId: string) {
    const assignment = await this.prisma.repairAssignment.findUnique({
      where: { id: assignmentId },
      include: { repairStep: { include: { part: true } }, sourceGateStep: true }
    });
    if (!assignment) throw new NotFoundException(`Repair assignment ${assignmentId} was not found`);
    if (assignment.userId !== userId) throw new ForbiddenException('Students can only read their own repair assignment');
    return {
      id: assignment.id,
      status: assignment.status,
      repair: JSON.parse(assignment.repairStep.contentJson || '{}'),
      returnPartId: assignment.repairStep.partId,
      sourceGateStepId: assignment.sourceGateStepId
    };
  }

  async submitAssignment(userId: string, assignmentId: string, answers: string[]) {
    const assignment = await this.prisma.repairAssignment.findUnique({
      where: { id: assignmentId },
      include: { repairStep: { include: { part: true } } }
    });
    if (!assignment) throw new NotFoundException(`Repair assignment ${assignmentId} was not found`);
    if (assignment.userId !== userId) throw new ForbiddenException('Students can only submit their own repair assignment');
    const repair = JSON.parse(assignment.repairStep.contentJson || '{}');
    const drills = Array.isArray(repair.drills) ? repair.drills : [];
    const score = drills.filter((drill: any, index: number) => {
      const expected = drill.answer || drill.solution || '';
      return String(answers[index] || '').trim() === String(expected).trim();
    }).length;
    const completed = score === drills.length || drills.length === 0;
    return this.prisma.repairAssignment.update({
      where: { id: assignment.id },
      data: {
        status: completed ? 'COMPLETED' : 'IN_PROGRESS',
        attempts: { increment: 1 },
        score,
        total: drills.length,
        resultJson: JSON.stringify({ answers })
      }
    }).then(updated => ({
      ...updated,
      returnPartId: assignment.repairStep.partId,
      sourceGateStepId: assignment.sourceGateStepId
    }));
  }
}
```

- [ ] **Step 2: Create controller and module**

Create `apps/api/src/repair/repair.controller.ts`:

```ts
import { Body, Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RepairService } from './repair.service';

@Controller('repair')
export class RepairController {
  constructor(private readonly repairService: RepairService) {}

  @UseGuards(JwtAuthGuard)
  @Get('assignments/active')
  getActive(@Request() req: any) {
    return this.repairService.getActiveAssignments(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('assignments/:assignmentId')
  getOne(@Request() req: any, @Param('assignmentId') assignmentId: string) {
    return this.repairService.getAssignment(req.user.id, assignmentId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('assignments/:assignmentId/submit')
  submit(@Request() req: any, @Param('assignmentId') assignmentId: string, @Body() body: { answers: string[] }) {
    return this.repairService.submitAssignment(req.user.id, assignmentId, body.answers || []);
  }
}
```

Create `apps/api/src/repair/repair.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RepairController } from './repair.controller';
import { RepairService } from './repair.service';

@Module({
  imports: [PrismaModule],
  controllers: [RepairController],
  providers: [RepairService],
  exports: [RepairService]
})
export class RepairModule {}
```

Register `RepairModule` in `apps/api/src/app.module.ts`.

- [ ] **Step 3: Integrate skill gate submission**

Extend `SubmitStepInput`:

```ts
selectedAnswers?: string[];
```

In `CoursesController.submitStep`, read the body field:

```ts
@Body("selectedAnswers") selectedAnswers?: string[]
```

Then pass it into `coursesService.submitStep`:

```ts
selectedAnswers,
```

In `CoursesService.checkStep`, branch before checkpoint logic:

```ts
if (step.type === 'SKILL_GATE') {
  const content = this.parseJson(step.contentJson);
  const tasks = Array.isArray(content.tasks) ? content.tasks : [];
  const selectedAnswers = Array.isArray((input as any).selectedAnswers) ? (input as any).selectedAnswers : [];
  const score = tasks.filter((task: any, index: number) => String(selectedAnswers[index] || '').trim() === String(task.answer || '').trim()).length;
  const passThreshold = Number(content.passThreshold || tasks.length);
  const passed = score >= passThreshold;
  if (!passed) {
    const repairStep = await this.prisma.step.findFirst({ where: { partId: step.partId, type: 'REPAIR' }, orderBy: { order: 'asc' } });
    if (repairStep) {
      const assignment = await this.repairService.createAssignment(input.userId, step.id, repairStep.id, score, tasks.length, { selectedAnswers });
      return {
        isCorrect: false,
        result: JSON.stringify({ score, total: tasks.length }),
        feedback: 'Додаткова практика для впевненості допоможе швидко закріпити основу.',
        needsRepair: true,
        repairAssignmentId: assignment.id
      };
    }
  }
  return {
    isCorrect: passed,
    result: JSON.stringify({ score, total: tasks.length }),
    feedback: passed ? '✅ Основа є. Йдемо далі.' : 'Потрібна коротка додаткова практика.'
  };
}
```

Inject `RepairService` into `CoursesService` constructor and import `RepairModule`
into `CoursesModule`.

- [ ] **Step 4: Return repair fields from submit**

In `submitStep`, include optional fields from `check`:

```ts
return {
  success: true,
  isCorrect: check.isCorrect,
  result: check.result,
  feedback: check.feedback,
  needsRepair: check.needsRepair || false,
  repairAssignmentId: check.repairAssignmentId || null
};
```

- [ ] **Step 5: Run API verification**

Run:

```bash
npm run typecheck --workspace apps/api
npx playwright test e2e/skill-gate-repair.smoke.spec.ts
```

Expected: API typecheck passes and the smoke passes through repair endpoints.

### Task 6: Add Student Learning UI

**Files:**
- Create: `apps/web/src/api/repair.ts`
- Create: `apps/web/src/components/learning/SkillGateStep.vue`
- Create: `apps/web/src/components/learning/RepairPracticePanel.vue`
- Modify: `apps/web/src/views/LearningView.vue`

- [ ] **Step 1: Add repair API**

Create `apps/web/src/api/repair.ts`:

```ts
import { api } from '@/api';

export const getActiveRepairAssignments = () => api.get('/repair/assignments/active');
export const getRepairAssignment = (assignmentId: string) => api.get(`/repair/assignments/${assignmentId}`);
export const submitRepairAssignment = (assignmentId: string, answers: string[]) =>
  api.post(`/repair/assignments/${assignmentId}/submit`, { answers });
```

- [ ] **Step 2: Create `SkillGateStep.vue`**

```vue
<script setup lang="ts">
const props = defineProps<{ content: any }>();
const emit = defineEmits<{ submit: [answers: string[]] }>();
const answers = ref<string[]>([]);
</script>

<template>
  <section data-testid="skill-gate-step" class="learning-card">
    <h2>{{ content.title }}</h2>
    <article v-for="(task, index) in content.tasks" :key="task.clientId" class="checkpoint-card">
      <p>{{ task.question }}</p>
      <button
        v-for="option in task.options"
        :key="option"
        class="btn btn-ghost btn-sm"
        @click="answers[index] = option"
      >
        {{ option }}
      </button>
    </article>
    <button class="btn btn-primary" @click="$emit('submit', answers)">Перевірити основу</button>
  </section>
</template>
```

- [ ] **Step 3: Create `RepairPracticePanel.vue`**

```vue
<script setup lang="ts">
const props = defineProps<{ assignment: any }>();
const emit = defineEmits<{ complete: [answers: string[]] }>();
const answers = ref<string[]>([]);
</script>

<template>
  <section data-testid="repair-practice-panel" class="learning-card">
    <h2>Додаткова практика для впевненості</h2>
    <p>{{ assignment.repair.framing }}</p>
    <article v-for="(drill, index) in assignment.repair.drills" :key="drill.clientId" class="checkpoint-card">
      <p>{{ drill.question }}</p>
      <textarea v-if="drill.starterCode" v-model="answers[index]" class="code-editor"></textarea>
      <div v-else>
        <button v-for="option in drill.options || []" :key="option" class="btn btn-ghost btn-sm" @click="answers[index] = option">
          {{ option }}
        </button>
      </div>
    </article>
    <button class="btn btn-primary" @click="$emit('complete', answers)">Завершити практику</button>
  </section>
</template>
```

- [ ] **Step 4: Wire `LearningView.vue`**

In the step submit handler:

```ts
if (response.data.needsRepair && response.data.repairAssignmentId) {
  const assignmentResponse = await getRepairAssignment(response.data.repairAssignmentId);
  activeRepairAssignment.value = assignmentResponse.data;
  return;
}
```

Render:

```vue
<RepairPracticePanel
  v-if="activeRepairAssignment"
  :assignment="activeRepairAssignment"
  @complete="completeRepair"
/>
<SkillGateStep
  v-else-if="currentStep.type === 'SKILL_GATE'"
  :content="currentStepContent"
  @submit="submitSkillGate"
/>
```

Add completion:

```ts
const completeRepair = async (answers: string[]) => {
  const response = await submitRepairAssignment(activeRepairAssignment.value.id, answers);
  if (response.data.status === 'COMPLETED') {
    activeRepairAssignment.value = null;
    message.value = 'Практику завершено. Можна повернутися до кроку.';
  }
};
```

- [ ] **Step 5: Run web verification**

Run:

```bash
npm run typecheck --workspace apps/web
npx playwright test e2e/skill-gate-repair.smoke.spec.ts
```

Expected: web typecheck passes and the full smoke passes.

### Task 7: Full Slice 5 Verification

**Files:**
- Verify existing code only.

- [ ] **Step 1: Run focused checks**

Run:

```bash
npm run typecheck --workspace apps/api
npm run typecheck --workspace apps/web
npx playwright test e2e/skill-gate-repair.smoke.spec.ts
npx playwright test e2e/learning-progress.smoke.spec.ts
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
```

Expected: all commands pass.

- [ ] **Step 2: Commit**

Run:

```bash
git add apps/api/prisma/schema.prisma apps/api/src/prompts/skill-gate.types.ts apps/api/src/prompts/skill-gate.service.ts apps/api/src/prompts/prompts.controller.ts apps/api/src/prompts/prompts.module.ts apps/api/src/repair apps/api/src/app.module.ts apps/api/src/courses/courses.service.ts apps/api/src/courses/courses.module.ts apps/api/prisma/seed.ts apps/web/src/api/repair.ts apps/web/src/components/learning/SkillGateStep.vue apps/web/src/components/learning/RepairPracticePanel.vue apps/web/src/views/LearningView.vue apps/web/src/views/TeacherAiGeneratorView.vue e2e/skill-gate-repair.smoke.spec.ts
git commit -m "Add skill gate and repair flow"
```

## Self-Review Notes

- Spec coverage: P-04 generation, P-05 generation, teacher approval, student
  failure routing, repair assignment ownership, and return flow are covered.
- Type consistency: repair assignment fields, endpoint names, and component
  event names match across sections.
- Scope: analytics, competitions, prompt dashboards, and auto-publishing remain
  outside this slice.
