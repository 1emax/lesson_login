import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from './ai.service';
import { GenerateThemePlanInput, ThemePlanOutput, fallbackThemePlan, normalizeThemePlanOutput } from './theme-plan.types';
import { GenerationLog, GenerationSet } from '@prisma/client';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function asRecord(val: unknown): Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val) ? (val as Record<string, unknown>) : {};
}

function asString(val: unknown, fallback: string): string {
  return typeof val === 'string' ? val : fallback;
}

function asOptionalString(val: unknown): string | undefined {
  return typeof val === 'string' ? val : undefined;
}

function asNumber(val: unknown, fallback: number): number {
  return typeof val === 'number' ? val : fallback;
}

function isThemePlanLevel(val: unknown): val is 'beginner' | 'basic' | 'intermediate' {
  return val === 'beginner' || val === 'basic' || val === 'intermediate';
}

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
      await this.createThemePlanVariant(generationSet.id, version, input, index);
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
    await this.createThemePlanVariant(generationSet.id, version, input, nextIndex, generationSet.logs.at(-1)?.id);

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

    if (existing.status === 'SAVED_TO_DRAFT') {
      return this.parseSavedDraftMetadata(existing.outputJson);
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

      const parts = await Promise.all(
        output.theme.parts.map((part, index) =>
          tx.coursePart.create({
            data: {
              themeId: theme.id,
              title: part.title,
              order: index + 1,
              stepsCount: 0
            }
          })
        )
      );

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
    version: { id: string, content: string },
    input: GenerateThemePlanInput,
    variantIndex: number,
    parentLogId?: string
  ) {
    const resolvedPrompt = this.resolvePrompt(version.content, input, variantIndex);
    const rawOutput = await this.aiService.generateJson<unknown>(
      resolvedPrompt,
      fallbackThemePlan(input, variantIndex)
    );
    const output = normalizeThemePlanOutput(rawOutput, input, variantIndex);

    return this.prisma.generationLog.create({
      data: {
        generationSetId,
        versionId: version.id,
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

  private resolvePrompt(content: string, input: GenerateThemePlanInput, variantIndex: number) {
    let resolved = content;
    const placeholders = ['{courseId}', '{themeTitle}', '{coverage}', '{studentLevel}', '{teacherNotes}', '{variantIndex}'];
    const hasPlaceholders = placeholders.some(p => resolved.includes(p));

    // Replace placeholders
    resolved = resolved.replace(/{courseId}/g, input.courseId)
      .replace(/{themeTitle}/g, input.themeTitle)
      .replace(/{coverage}/g, input.coverage)
      .replace(/{studentLevel}/g, input.studentLevel)
      .replace(/{teacherNotes}/g, input.teacherNotes || '')
      .replace(/{variantIndex}/g, String(variantIndex));

    if (!hasPlaceholders) {
      resolved += '\n\n' + [
        'Context parameters:',
        `Course id: ${input.courseId}`,
        `Theme title: ${input.themeTitle}`,
        `Coverage: ${input.coverage}`,
        `Student level: ${input.studentLevel}`,
        `Teacher notes: ${input.teacherNotes || ''}`,
        `Variant index: ${variantIndex}`,
        'Return shape: { "theme": { "title": string, "summary": string, "targetLevel": "beginner|basic|intermediate", "estimatedMinutes": number, "parts": [ { "clientId": string, "title": string, "summary": string, "estimatedMinutes": number, "newConcepts": string[], "reviewConcepts": string[], "requiredConcepts": string[], "excludedConcepts": string[], "stepPattern": string[], "difficultyFocus": number[], "layerFocus": string[], "needsSkillGate": boolean } ] } }'
      ].join('\n');
    }

    return resolved;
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

  private mapVariant(log: GenerationLog) {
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
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new BadRequestException('Malformed input JSON');
    }
    const record = asRecord(parsed);
    return {
      courseId: asString(record.courseId, ''),
      themeTitle: asString(record.themeTitle, ''),
      coverage: asString(record.coverage, ''),
      studentLevel: isThemePlanLevel(record.studentLevel) ? record.studentLevel : 'basic',
      teacherNotes: asOptionalString(record.teacherNotes),
      variantCount: asNumber(record.variantCount, 1),
      pauseMs: asNumber(record.pauseMs, 0)
    };
  }

  private parseSavedDraftMetadata(outputJson: string): { themeId: string; partIds: string[] } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(outputJson);
    } catch {
      throw new BadRequestException('Malformed draft metadata JSON');
    }
    const rawOutput = asRecord(parsed);
    const savedDraft = asRecord(rawOutput.savedDraft);
    const themeId = asOptionalString(savedDraft.themeId);

    if (!themeId) {
      throw new BadRequestException('Missing themeId in draft metadata');
    }

    if (!Array.isArray(savedDraft.partIds)) {
      throw new BadRequestException('Missing partIds in draft metadata');
    }

    const partIds = savedDraft.partIds;
    if (partIds.length === 0) {
      throw new BadRequestException('Empty partIds in draft metadata');
    }

    if (!partIds.every(id => typeof id === 'string')) {
      throw new BadRequestException('Invalid partIds in draft metadata');
    }

    return { themeId, partIds: partIds as string[] };
  }

  private parseOutput(value: string, input: GenerateThemePlanInput, variantIndex: number) {
    try {
      const parsed: unknown = JSON.parse(value);
      return normalizeThemePlanOutput(parsed, input, variantIndex);
    } catch {
      return fallbackThemePlan(input, variantIndex);
    }
  }

  private inputFromLatestLog(generationSet: GenerationSet & { logs: GenerationLog[] }, teacherComments: string): GenerateThemePlanInput {
    if (!generationSet.courseId) {
      throw new BadRequestException('Generation set must have a courseId');
    }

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
