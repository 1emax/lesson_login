# Skill Gate And Repair Generation P-04/P-05 Design

## Date

2026-06-06

## Status

Draft direction for Slice 5 implementation planning.

## Goal

Implement the platform's strongest learning differentiator: prerequisite
skill-gate checks, automatic repair practice for failed gates, and return to
the original lesson flow after repair.

## Source Of Truth

Product direction comes from `idea.txt`, `AGENTS.md`, the core domain concepts
in the handoff, and the slice roadmap in
`docs/superpowers/specs/2026-06-06-ai-pipeline-slice-roadmap.md`.

## Prerequisite

This slice assumes previous AI content slices exist:

- P-01 theme-plan generation with concepts;
- P-02/P-03 part and exercise generation;
- unpublished generated `Step` drafts;
- course editor for reviewing and publishing generated content.

Skill gates depend on real concepts, step patterns, exercises, and teacher
approval.

## Product Behavior

Teacher workflow:

1. Teacher selects a part or a specific practice step.
2. Teacher clicks `Згенерувати Skill Gate`.
3. P-04 generates 3-5 tiny prerequisite checks.
4. Teacher reviews/edits/accepts the gate.
5. Accepted gate is saved as an unpublished `SKILL_GATE` step before the target
   practice/project step.
6. Teacher clicks `Згенерувати Repair`.
7. P-05 generates short targeted repair drills connected to the gate concepts.
8. Teacher reviews and saves the repair draft.
9. Teacher publishes gate and repair content when ready.

Student workflow:

1. Student reaches a published `SKILL_GATE` step.
2. Student answers 3-5 tiny tasks.
3. Passing score unlocks the next step.
4. Failing score creates an individual repair assignment.
5. Student completes repair practice.
6. After repair completion, the student returns to the original part/step.

Repair is framed positively as extra confidence practice, not punishment.

## P-04 Skill Gate Output Shape

```ts
interface SkillGateOutput {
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
```

P-04 tasks stay tiny. They check prerequisite understanding before the student
starts the target work.

## P-05 Repair Output Shape

```ts
interface RepairDrillOutput {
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

Repair drills are short, focused, and confidence-building.

## Data Model

Use existing `StepType.SKILL_GATE` and `StepType.REPAIR`.

Add a small assignment model to track individual repair routing:

```text
RepairAssignment
  userId
  sourceGateStepId
  repairStepId
  status: ASSIGNED | IN_PROGRESS | COMPLETED
  attempts
  score
  total
  resultJson
```

The repair content itself is stored in a `Step` with type `REPAIR`. The
assignment decides which student sees it and when they return to the original
lesson flow.

## Backend Behavior

Generation endpoints are teacher-only:

```text
POST /prompts/skill-gates/generation-sets
POST /prompts/skill-gates/variants/:variantId/accept
POST /prompts/skill-gates/variants/:variantId/save-draft
POST /prompts/repair-drills/generation-sets
POST /prompts/repair-drills/variants/:variantId/accept
POST /prompts/repair-drills/variants/:variantId/save-draft
```

Student repair endpoints are student-owned:

```text
GET /repair/assignments/active
GET /repair/assignments/:assignmentId
POST /repair/assignments/:assignmentId/submit
```

Rules:

- students can read only their own repair assignments;
- failing a gate creates or reuses an active assignment for that user/gate;
- completing repair marks the assignment `COMPLETED`;
- a completed repair lets the student retry or continue from the gate context;
- repair content is not exposed to other students through normal part reads
  unless teacher explicitly publishes it as normal content.

## UI Design

Teacher UI:

- AI generator adds `Skill Gate` and `Repair` modes for part/step context;
- course editor AI action bar exposes gate/repair generation from selected
  part or step;
- generated gate and repair drafts show tasks, pass threshold, concepts, and
  return target.

Student UI:

- learning screen renders `SKILL_GATE` as compact 3-5 question check;
- failed gate response opens a repair panel/page;
- repair UI uses positive wording: `Додаткова практика для впевненості`;
- after repair completion, show `Повернутися до кроку`.

## Non-Goals

- Do not build full diagnostics analytics.
- Do not build prompt A/B dashboards.
- Do not create competition mechanics.
- Do not add parent accounts or social features.
- Do not auto-publish generated gates or repairs.

## Verification Expectations

- Teacher can generate three skill-gate variants by default.
- Teacher can accept and save a gate as an unpublished `SKILL_GATE` step.
- Teacher can generate and save repair drills as an unpublished `REPAIR` step.
- Student cannot call generation endpoints.
- Student failing a gate receives an individual repair assignment.
- Student can read only their own active repair assignment.
- Completing repair marks the assignment completed and returns the student to
  the original lesson flow.
- Published content rules remain intact: draft gates/repairs stay hidden from
  normal student part reads.
