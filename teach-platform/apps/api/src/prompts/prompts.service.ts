import { Injectable, NotFoundException } from "@nestjs/common";
import { AiService } from "./ai.service";
import { PrismaService } from "../prisma/prisma.service";

interface CreateGenerationSetInput {
  scopeType?: string;
  courseId?: string;
  themeId?: string;
  partId?: string;
  variantCount?: number;
  pauseMs?: number;
  teacherComments?: string;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

@Injectable()
export class PromptsService {
  constructor(
    private readonly aiService: AiService,
    private readonly prisma: PrismaService
  ) {}

  async getAnalytics() {
    return this.prisma.promptVersion.findMany({
      include: {
        template: true,
        logs: true
      }
    });
  }

  async createGenerationSet(input: CreateGenerationSetInput) {
    const variantCount = this.clampNumber(input.variantCount, 3, 1, 6);
    const pauseMs = this.clampNumber(input.pauseMs, 10000, 0, 60000);
    const version = await this.getActivePromptVersion('P-01 Theme Plan');

    const generationSet = await this.prisma.generationSet.create({
      data: {
        scopeType: input.scopeType || 'generic',
        courseId: input.courseId || null,
        themeId: input.themeId || null,
        partId: input.partId || null,
        variantCount,
        pauseMs,
        teacherComment: input.teacherComments || null
      }
    });

    for (let index = 1; index <= variantCount; index += 1) {
      if (index > 1 && pauseMs > 0) {
        await delay(pauseMs);
      }
      await this.createVariantLog({
        generationSetId: generationSet.id,
        versionId: version.id,
        variantIndex: index,
        teacherComments: input.teacherComments || '',
        scope: generationSet.scopeType,
        courseId: generationSet.courseId,
        themeId: generationSet.themeId,
        partId: generationSet.partId
      });
    }

    return this.getGenerationSet(generationSet.id);
  }

  async addGenerationVariant(setId: string, teacherComments: string) {
    const generationSet = await this.prisma.generationSet.findUnique({
      where: { id: setId },
      include: { logs: { orderBy: { variantIndex: 'asc' } } }
    });
    if (!generationSet) {
      throw new NotFoundException(`Generation set ${setId} was not found`);
    }

    const version = await this.getActivePromptVersion('P-01 Theme Plan');
    const latestLog = generationSet.logs.at(-1);
    const nextIndex = (latestLog?.variantIndex || generationSet.logs.length) + 1;
    await this.createVariantLog({
      generationSetId: generationSet.id,
      versionId: version.id,
      variantIndex: nextIndex,
      parentLogId: latestLog?.id,
      teacherComments,
      scope: generationSet.scopeType,
      courseId: generationSet.courseId,
      themeId: generationSet.themeId,
      partId: generationSet.partId
    });

    return this.getGenerationSet(generationSet.id);
  }

  async generateHomework(weakConcepts: string[], currentTopic: string) {
    const prompt = `
      You are an expert programming tutor. 
      The student is currently learning "${currentTopic}". 
      However, they are struggling with these concepts: ${weakConcepts.join(', ')}.
      
      Generate a customized, bite-sized homework task (using JavaScript) that tests their understanding of the current topic while reinforcing their weak concepts.
      
      Return ONLY a JSON object with the following structure:
      {
        "taskDescription": "String describing the task",
        "starterCode": "String of JS code for the student to start with",
        "validationRules": ["Array of strings describing what must be true for the code to pass"]
      }
    `;

    const fallback = {
      taskDescription: `Створіть об'єкт cat, який має властивість name і метод meow(). (Fallback mockup)`,
      starterCode: `const cat = {\n  \n};`,
      validationRules: ["Має бути створено об'єкт cat", "cat.name має існувати"]
    };

    return this.aiService.generateJson(prompt, fallback);
  }

  async diagnoseStudentStruggle(code: string, errorMsg: string, task: string) {
    const prompt = `
      You are a patient programming tutor.
      Task: ${task}
      Student's Code:
      \`\`\`js
      ${code}
      \`\`\`
      Error/Output: ${errorMsg}
      
      The student is stuck. Provide a short, friendly pedagogical hint in Ukrainian. 
      DO NOT give the direct answer or the fixed code. Point them in the right direction.
    `;

    const fallback = "Схоже, ти забув додати властивість або метод. Перевір синтаксис об'єкта! (Fallback)";

    return this.aiService.generateText(prompt, fallback);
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
      scopeType: generationSet.scopeType,
      courseId: generationSet.courseId,
      themeId: generationSet.themeId,
      partId: generationSet.partId,
      variantCount: generationSet.variantCount,
      pauseMs: generationSet.pauseMs,
      variants: generationSet.logs.map(log => ({
        id: log.id,
        variantIndex: log.variantIndex || 0,
        status: log.status,
        model: log.model,
        teacherComments: log.teacherComments,
        inputJson: log.inputJson,
        outputJson: log.outputJson,
        createdAt: log.createdAt
      }))
    };
  }

  private async createVariantLog(input: {
    generationSetId: string;
    versionId: string;
    variantIndex: number;
    parentLogId?: string;
    teacherComments: string;
    scope: string;
    courseId: string | null;
    themeId: string | null;
    partId: string | null;
  }) {
    const inputJson = JSON.stringify({
      scope: input.scope,
      courseId: input.courseId,
      themeId: input.themeId,
      partId: input.partId,
      teacherComments: input.teacherComments,
      variantIndex: input.variantIndex
    });
    const fallback = {
      title: `Варіант ${input.variantIndex}`,
      parts: [
        {
          title: `Чернетка структури ${input.variantIndex}`,
          goal: 'Учитель переглядає і вирішує, чи підходить структура.',
          steps: ['Пояснення', 'Приклад', 'Практика', 'Чекпоінт']
        }
      ]
    };
    const output = await this.aiService.generateJson(
      `Generate variant ${input.variantIndex} for ${input.scope}. Return JSON only. Teacher comments: ${input.teacherComments}`,
      fallback
    );

    return this.prisma.generationLog.create({
      data: {
        versionId: input.versionId,
        generationSetId: input.generationSetId,
        variantIndex: input.variantIndex,
        parentLogId: input.parentLogId || null,
        inputJson,
        outputJson: JSON.stringify(output),
        model: 'gemini-2.5-flash',
        status: 'GENERATED',
        teacherComments: input.teacherComments || null
      }
    });
  }

  private async getActivePromptVersion(templateName: string) {
    const version = await this.prisma.promptVersion.findFirst({
      where: { template: { name: templateName }, isActive: true },
      include: { template: true }
    });
    if (version) return version;

    const template = await this.prisma.promptTemplate.upsert({
      where: { name: templateName },
      update: {},
      create: {
        name: templateName,
        description: 'Runtime-created prompt template for development fallback.'
      },
      include: { versions: { orderBy: { version: 'desc' } } }
    });
    const latestVersion = template.versions[0]?.version || 0;
    const createdVersion = await this.prisma.promptVersion.create({
      data: {
        templateId: template.id,
        version: latestVersion + 1,
        content: 'Return structured JSON for teacher review.',
        isActive: true
      },
      include: { template: true }
    });
    return createdVersion;
  }

  private clampNumber(value: number | undefined, fallback: number, min: number, max: number) {
    if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
  }
}
