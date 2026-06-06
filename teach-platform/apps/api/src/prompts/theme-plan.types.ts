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

const asRecord = (value: unknown): Record<string, unknown> => {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
};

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
  return next.length > 0 ? Array.from(new Set(next)) : ['A', 'B'] as ThemePlanLayer[];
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
  const rawObject = asRecord(raw);
  const rawTheme = Object.keys(asRecord(rawObject.theme)).length > 0 ? asRecord(rawObject.theme) : rawObject;
  const fallback = fallbackThemePlan(input, variantIndex);
  const rawParts = Array.isArray(rawTheme.parts) ? rawTheme.parts : fallback.theme.parts;
  const parts = rawParts.map((rawPart, index): ThemePlanPartOutput => {
    const part = asRecord(rawPart);
    return {
      clientId: asString(part.clientId, `part-${variantIndex}-${index + 1}`),
      title: asString(part.title, `${input.themeTitle} - частина ${index + 1}`),
      summary: asString(part.summary, 'Коротка навчальна частина для перевірки вчителем.'),
      estimatedMinutes: asMinutes(part.estimatedMinutes, 20),
      newConcepts: asStringArray(part.newConcepts),
      reviewConcepts: asStringArray(part.reviewConcepts),
      requiredConcepts: asStringArray(part.requiredConcepts),
      excludedConcepts: asStringArray(part.excludedConcepts),
      stepPattern: asStepPattern(part.stepPattern),
      difficultyFocus: asDifficulty(part.difficultyFocus),
      layerFocus: asLayers(part.layerFocus),
      needsSkillGate: Boolean(part.needsSkillGate)
    };
  });
  const targetLevel = typeof rawTheme.targetLevel === 'string' && allowedLevels.has(rawTheme.targetLevel)
    ? rawTheme.targetLevel as ThemePlanLevel
    : input.studentLevel;

  return {
    theme: {
      title: asString(rawTheme.title, fallback.theme.title),
      summary: asString(rawTheme.summary, fallback.theme.summary),
      targetLevel,
      estimatedMinutes: asMinutes(rawTheme.estimatedMinutes, parts.reduce((sum, part) => sum + part.estimatedMinutes, 0)),
      parts: parts.length > 0 ? parts : fallback.theme.parts
    }
  };
};
