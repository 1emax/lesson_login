# AI Pipeline Slice Roadmap

## Date

2026-06-06

## Purpose

Keep the AI content-generation roadmap durable so future agents do not treat
later work as forgotten or accidentally pull analytics/polish into the early
content-generation slices.

## Source Of Truth

Product direction comes from `idea.txt`, `AGENTS.md`, and selected designs in
`pages/`. Current code, audits, and older AI-written plans are evidence and may
contain mistakes.

## Slice Order

### Slice 1: Course Area And AI Variant Foundation

Spec:

- `docs/superpowers/specs/2026-06-06-course-area-route-design.md`

Plan:

- `docs/superpowers/plans/2026-06-06-course-area-first-slice.md`

Builds:

- `/teacher/courses` course hub;
- `/teacher/courses/:courseId` course overview;
- `/teacher/courses/:courseId/edit` editor route;
- path-based generator routes;
- generation sets and append-only variant storage;
- default 3 separate AI requests with 10 second default pause;
- single-result regeneration by default.

This slice creates the correct places and durable storage. It does not need to
produce final teaching-quality AI content yet.

### Slice 2: Real AI Theme Generation P-01

Spec:

- `docs/superpowers/specs/2026-06-06-ai-theme-generation-p01-design.md`

Plan:

- `docs/superpowers/plans/2026-06-06-ai-theme-generation-p01.md`

Builds:

- real P-01 prompt runtime from active `PromptVersion`;
- structured theme-plan generation;
- validation and normalization of AI output;
- teacher comparison of generated variants;
- edit/accept/reject statuses for variants;
- accepted theme plan saved as draft theme/part structure only.

This slice makes AI propose theme structure. It should not yet generate full
lesson steps.

### Slice 3: AI Part And Exercise Generation P-02/P-03

Spec:

- `docs/superpowers/specs/2026-06-06-ai-part-exercise-generation-p02-p03-design.md`

Plan:

- `docs/superpowers/plans/2026-06-06-ai-part-exercise-generation-p02-p03.md`

Builds:

- part-content generation from an accepted theme-plan part;
- explanations, examples, practice tasks, checkpoints, hints, and solutions;
- generated code snippets with explicit code labels: `runnable`,
  `broken-example`, `idea-sketch`, or `workspace`;
- exercise-check config suitable for the existing submission/sandbox pipeline;
- accepted generated part content saved as unpublished `Step` drafts.

This slice turns accepted structure into teachable draft content, but the
teacher still publishes manually.

### Slice 4: Course Editor Upgrade

Spec:

- `docs/superpowers/specs/2026-06-06-course-editor-upgrade-design.md`

Plan:

- `docs/superpowers/plans/2026-06-06-course-editor-upgrade.md`

Builds:

- `pages/course-editor.html` design parity for the editor route;
- tree sidebar for courses/themes/parts/steps;
- richer guided step editor;
- assertion rows;
- hints and solution sections;
- difficulty ladder and layer fields;
- duplicate/delete/move controls where backend support exists;
- scoped AI action bar from course/theme/part/step context.

This slice improves teacher editing ergonomics after generated drafts exist.

### Slice 5: Skill Gate And Repair Generation P-04/P-05

Spec:

- `docs/superpowers/specs/2026-06-06-skill-gate-repair-p04-p05-design.md`

Plan:

- `docs/superpowers/plans/2026-06-06-skill-gate-repair-p04-p05.md`

Builds:

- prerequisite skill-gate generation;
- 3-5 tiny gate tasks before project steps;
- repair-drill generation for failed gates;
- failure -> repair practice -> return to original step orchestration;
- individual repair content source for homework and live lessons.

This slice implements the strongest learning differentiator. It should follow
basic AI content generation because it depends on generated concepts, parts,
and exercises.

## Later Work

The following work is intentionally later. Do not pull it into slices 1 or 2
unless the user explicitly changes priority.

- AI analytics charts and polished dashboards.
- Quality scores based on pass rate, attempts, time, and help requests.
- A/B prompt-version comparison UI.
- Cost, token, and timing charts.
- Model comparison dashboards.
- Prompt experimentation reports.
- Rate limiting and quota UX beyond basic backend safety.
- Background job queues for long generation batches.
- Rich notification system for completed background generation.
- Full prompt marketplace or prompt library management.
- Fine-grained generated-content diff tools.
- Automatic quality recommendations based on student outcomes.

These depend on real generation logs and real student outcome data. Build the
content generation workflow first, then analytics can become meaningful instead
of decorative.

## Dependency Notes

- Slice 2 depends on Slice 1's generation set and variant storage.
- Slice 3 depends on Slice 2's accepted theme plan structure.
- Slice 4 can start after Slice 1, but it becomes more useful after Slice 3.
- Slice 5 depends on generated concepts and exercise shapes from Slices 2 and 3.
- Analytics depends on all previous slices producing real `GenerationLog` and
  outcome data.
