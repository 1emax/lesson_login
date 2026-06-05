# AI Theme Generation P-01 Design

## Date

2026-06-06

## Status

Approved direction from conversation; ready for implementation planning.

## Goal

Implement the second AI pipeline slice: real P-01 theme-plan generation with
teacher review, editable variants, accept/reject state, and saving accepted
theme structure as draft course content.

## Source Of Truth

Product direction comes from `idea.txt`, `AGENTS.md`, `pages/ai-generator-v2-split.html`,
and the slice roadmap in
`docs/superpowers/specs/2026-06-06-ai-pipeline-slice-roadmap.md`.

## Prerequisite

This slice assumes Slice 1 exists:

- path-based AI generator routes;
- generation sets;
- variant storage;
- default 3 separate AI requests with 10 second default pause;
- single-result regeneration;
- course hub and course overview links.

If Slice 1 is not implemented yet, implement
`docs/superpowers/plans/2026-06-06-course-area-first-slice.md` first.

## Product Behavior

The teacher opens a course-scoped generator route, for example:

```text
/teacher/courses/c_python/generate
```

The teacher enters:

- course;
- new theme title;
- what the theme should cover;
- student level;
- teacher notes;
- variant count and pause settings.

When generation starts, the system creates P-01 variants using separate AI
requests. Each variant is a structured theme plan, not full lesson content.

The teacher can:

- switch between variants;
- inspect parts, concept tags, estimated duration, and step pattern;
- edit a variant locally;
- reject weak variants;
- regenerate one additional variant from comments;
- accept the preferred variant;
- save the accepted variant as draft `Theme` and `CoursePart` rows.

Students must not see accepted generated structure until later content exists
and teacher publishes student-visible steps.

## P-01 Output Shape

Each variant output must normalize to this shape:

```ts
interface ThemePlanVariantOutput {
  theme: {
    title: string;
    summary: string;
    targetLevel: 'beginner' | 'basic' | 'intermediate';
    estimatedMinutes: number;
    parts: Array<{
      clientId: string;
      title: string;
      summary: string;
      estimatedMinutes: number;
      newConcepts: string[];
      reviewConcepts: string[];
      requiredConcepts: string[];
      excludedConcepts: string[];
      stepPattern: Array<'EXPLANATION' | 'EXAMPLE' | 'PRACTICE' | 'CHECKPOINT' | 'SKILL_GATE' | 'REPAIR'>;
      difficultyFocus: Array<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>;
      layerFocus: Array<'A' | 'B' | 'C'>;
      needsSkillGate: boolean;
    }>;
  };
}
```

The backend must validate and normalize AI output. Invalid or missing fields
must fall back to useful draft values rather than blocking teaching.

## Prompt Runtime

P-01 must use the active `PromptVersion` for the P-01 theme-plan template.

Rules:

- prompt template and version are loaded from database;
- prompt text supports placeholders;
- exact resolved input is stored in `GenerationLog.inputJson`;
- exact normalized output is stored in `GenerationLog.outputJson`;
- model is stored per variant;
- fallback output still creates a `GenerationLog`;
- teacher comments are stored for each variant request.

The prompt should tell the model to produce Ukrainian teacher-facing structured
JSON for a teenager coding-school course.

## Variant Statuses

Variants are append-only. Status changes do not delete output.

Allowed statuses for this slice:

- `GENERATED`;
- `EDITED`;
- `REJECTED`;
- `ACCEPTED`;
- `SAVED_TO_DRAFT`.

Accepting one variant should mark that variant `ACCEPTED`. Other variants stay
available for comparison and may remain `GENERATED`, `EDITED`, or `REJECTED`.

Saving accepted structure to course drafts updates the accepted variant to
`SAVED_TO_DRAFT` and records the created `themeId` in variant metadata or
output JSON.

## Draft Save Behavior

Saving an accepted P-01 variant creates:

- one `Theme` under the selected course;
- one `CoursePart` per accepted part;
- zero `Step` rows.

This slice creates structure only. Part and step content belongs to Slice 3.

Created parts should have:

- correct order;
- title from the variant;
- `stepsCount` set to `0`;
- concept metadata saved if the current schema supports it.

If the current schema lacks concept metadata columns, store only title/order now
and keep concept metadata inside the generation log. Do not expand schema for
concept metadata in this slice unless needed by existing code.

## UI Design

Use `pages/ai-generator-v2-split.html`.

Required UI states:

- empty state before generation;
- generating state with visible variant progress;
- variant switcher;
- editable theme title and part cards;
- reject/accept actions per variant;
- regenerate-one action with teacher comment;
- save accepted variant as draft structure;
- success state linking back to `/teacher/courses/:courseId/edit`;
- error/fallback state that still shows a usable draft.

The default view shows the generated structure tab. Content and preview tabs may
remain disabled or informational in this slice because P-02/P-03 are not yet
implemented.

## Backend Endpoints

Build on Slice 1 generation sets.

Recommended endpoints:

```text
POST /prompts/theme-plan/generation-sets
POST /prompts/theme-plan/generation-sets/:setId/variants
PATCH /prompts/theme-plan/variants/:variantId
POST /prompts/theme-plan/variants/:variantId/accept
POST /prompts/theme-plan/variants/:variantId/save-draft
```

All endpoints are teacher-only.

The generic Slice 1 endpoints may remain, but P-01-specific endpoints should own
P-01 validation, statuses, and save-to-draft behavior.

## Non-Goals

- Do not generate full step content.
- Do not generate exercises.
- Do not generate skill gates or repair drills.
- Do not build analytics charts.
- Do not auto-publish anything to students.
- Do not introduce course history or many-to-many group-course modeling.

## Verification Expectations

- Teacher can create a P-01 generation set with 3 variants by default.
- Each variant is a separate `GenerationLog` using active P-01 prompt version.
- Teacher can switch variants and see different stored outputs.
- Teacher can regenerate one additional variant with comments.
- Teacher can edit a variant and status becomes `EDITED`.
- Teacher can reject a variant and status becomes `REJECTED`.
- Teacher can accept one variant and status becomes `ACCEPTED`.
- Teacher can save accepted variant as one draft theme plus draft parts.
- No steps are created in this slice.
- Student cannot call P-01 generation, accept, or save endpoints.
- Generated draft structure is visible to teacher in the editor/overview, not
  visible as student lesson content.
