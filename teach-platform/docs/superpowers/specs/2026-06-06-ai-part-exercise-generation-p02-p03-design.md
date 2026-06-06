# AI Part And Exercise Generation P-02/P-03 Design

## Date

2026-06-06

## Status

Draft direction for Slice 3 implementation planning.

## Goal

Turn an accepted P-01 theme-plan part into teacher-reviewable lesson content:
explanations, examples, practice tasks, checkpoints, hints, solutions, and
exercise-check configuration saved as unpublished `Step` drafts.

## Source Of Truth

Product direction comes from `idea.txt`, `AGENTS.md`,
`pages/ai-generator-v2-split.html`, and the slice roadmap in
`docs/superpowers/specs/2026-06-06-ai-pipeline-slice-roadmap.md`.

Current code and previous generated docs are implementation evidence only.

## Prerequisite

This slice assumes Slice 1 and Slice 2 exist:

- path-based course/theme/part generator routes;
- generation sets and append-only variants;
- default three separate variant requests with a visible 10 second pause;
- real P-01 theme-plan generation;
- accepted P-01 output saved as draft `Theme` and `CoursePart` rows.

## Product Behavior

The teacher starts from a part-scoped generator route:

```text
/teacher/courses/:courseId/themes/:themeId/parts/:partId/generate
```

The page opens in the `Контент частин` context. The teacher chooses:

- target part;
- student level;
- known weak concepts or teacher notes;
- code language: Python, JavaScript, or Web/HTML where the course requires it;
- variant count and pause settings.

For a new run, the default is still three variants. Each visible variant is one
coherent candidate for the whole part. Internally, each candidate is produced
with logged P-02 and P-03 calls:

- P-02 generates the teachable part content and step sequence;
- P-03 fills practice/checkpoint exercises and checking configuration.

The teacher can switch between variants, inspect steps, edit generated content,
reject a weak variant, regenerate one additional variant with comments, accept
the preferred variant, and save it as unpublished `Step` drafts under the part.

Students never see generated steps until the teacher publishes them.

## Output Shape

Each part-content variant normalizes to this shape:

```ts
interface PartContentVariantOutput {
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

interface GeneratedStepDraft {
  clientId: string;
  type: 'EXPLANATION' | 'EXAMPLE' | 'PRACTICE' | 'CHECKPOINT';
  title: string;
  instructions: string;
  conceptTags: string[];
  difficultyLevel: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  layer: 'A' | 'B' | 'C' | null;
  codeSnippets: Array<{
    label: 'runnable' | 'broken-example' | 'idea-sketch' | 'workspace';
    language: 'python' | 'javascript' | 'html' | 'css';
    code: string;
  }>;
  exercise: null | {
    language: 'python' | 'javascript';
    starterCode: string;
    expectedOutput?: string;
    assertions: Array<{
      type: 'includes' | 'output_includes';
      value: string;
      message: string;
    }>;
    hints: string[];
    solution: string;
  };
  checkpoint: null | {
    question: string;
    options: string[];
    answer: string;
    explanation: string;
  };
}
```

PRACTICE steps must include `exercise`. CHECKPOINT steps must include
`checkpoint`. EXPLANATION and EXAMPLE steps may include code snippets and must
not require a solution.

## Step Draft Save Behavior

Saving an accepted variant creates `Step` rows under the selected `CoursePart`.

Rules:

- created steps are always `published: false`;
- step order starts after existing steps in the part;
- `contentJson` stores title, instructions, concept tags, difficulty, layer,
  and code snippets;
- `exerciseJson` stores exercise/checkpoint checking config, hints, and
  solution;
- `CoursePart.stepsCount` is recalculated after saving;
- accepted variant status becomes `SAVED_TO_DRAFT`;
- created `stepIds` are recorded in variant metadata or output JSON.

If the teacher saves the same accepted variant twice, the backend must return a
409-style error instead of creating duplicate steps.

## Prompt Runtime

P-02 and P-03 both use active `PromptVersion` records.

Required templates:

- `P-02 Part Content`;
- `P-03 Exercise Generation`.

Every AI call must create a `GenerationLog`, including fallback calls.

For one visible variant:

- one primary log stores the normalized P-02 part-content output;
- one or more P-03 logs store exercise output for the generated practice and
  checkpoint steps;
- the visible variant response includes the merged normalized output used by
  the teacher UI.

The prompt input must include the accepted P-01 part metadata, existing course
context, already-created sibling parts, target language, student level, and
teacher comments.

## UI Design

Use `pages/ai-generator-v2-split.html`.

Required states:

- part-scoped input panel;
- visible variant count and pause controls;
- generating progress for P-02 and P-03 phases;
- variant switcher;
- generated steps list with type, title, difficulty, layer, and code labels;
- inline edit for step title/instructions/code/hints/solution;
- accept, reject, regenerate-one, and save-as-draft actions;
- saved state linking to `/teacher/courses/:courseId/edit`;
- fallback state with usable draft content.

The `Структура теми` tab remains available for context. The `Контент частин`
tab is primary in this slice. The `Перегляд` tab should show a teacher preview
of the selected variant, not a student route.

## Backend Endpoints

Recommended teacher-only endpoints:

```text
POST /prompts/part-content/generation-sets
POST /prompts/part-content/generation-sets/:setId/variants
PATCH /prompts/part-content/variants/:variantId
POST /prompts/part-content/variants/:variantId/reject
POST /prompts/part-content/variants/:variantId/accept
POST /prompts/part-content/variants/:variantId/save-draft
```

The endpoints own P-02/P-03 validation, merged output normalization, statuses,
and step draft creation.

## Non-Goals

- Do not publish generated steps automatically.
- Do not build the full course editor redesign.
- Do not generate skill gates or repair drills.
- Do not build analytics charts or prompt comparison dashboards.
- Do not create image generation for examples in this slice.

## Verification Expectations

- Teacher can generate three part-content variants by default.
- Each variant uses separate AI requests and logs P-02/P-03 prompt versions.
- Teacher can switch variants and see different stored outputs.
- Teacher can regenerate one additional variant with comments.
- Teacher can edit a variant and status becomes `EDITED`.
- Teacher can reject a variant and status becomes `REJECTED`.
- Teacher can accept one variant and save it as unpublished `Step` drafts.
- Saved steps have correct type, order, `contentJson`, `exerciseJson`, and
  `published: false`.
- Student cannot call P-02/P-03 endpoints.
- Student cannot see generated draft steps through course or part reads.
