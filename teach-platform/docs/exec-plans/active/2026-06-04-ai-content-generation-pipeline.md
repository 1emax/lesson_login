# AI Content Generation Pipeline Implementation Plan

## Summary

Implement the missing primary content-creation workflow: teacher describes a
course/theme scope, AI proposes a theme structure, teacher reviews/regenerates,
AI generates part/step content, teacher accepts drafts, and only later publishes
student-visible content.

This plan is based on the current audit evidence in
`docs/research/2026-06-04-current-state-audit.md` and the stricter UI state
coverage in `docs/research/2026-06-04-ui-functionality-correctness-audit.md`.

## Current Relation Map

```text
Product goal -> idea.txt/AGENTS -> AI-assisted content creation is primary path -> current app only has manual editor fallback -> implement AI generator before lower-priority analytics polish
Schema -> PromptTemplate/PromptVersion/GenerationLog exist -> services do not use/log them -> add prompt runtime and generation logger first
Backend -> PromptsService hardcoded generateHomework/diagnose -> fallback behavior exists -> reuse fallback style but replace prompt strings with active PromptVersion records
Frontend -> TeacherCoursesView manual CRUD works -> generated content can be saved into existing Course/Theme/CoursePart/Step tables -> use current CRUD model as persistence target
UI audit -> TeacherCoursesView constructor/JSON modes work but are simpler than `pages/course-editor.html` -> keep manual editor as fallback while adding AI-first generation route -> do not block AI generator on full course-editor redesign
Design -> ai-generator-v2-split.html selected -> no route/view exists -> build Vue view matching split flow
Reference design -> ai-generator-v1-wizard.html tags only -> concept tags are useful -> do not implement wizard flow
Safety -> students see only published steps -> generated output must save as drafts -> teacher publishing remains explicit
Analytics -> `/teacher/analytics/ai` renders synthetic fallback metrics because seed has no prompt/log rows -> build GenerationLog wiring before treating analytics as useful -> AI plan should prioritize logging foundation over chart polish
```

## UI Audit Constraints

- Build the AI generator as a new teacher route (`/teacher/ai-generator`) based
  on `pages/ai-generator-v2-split.html`; borrow only concept-tag ideas from
  `pages/ai-generator-v1-wizard.html`.
- Keep `TeacherCoursesView` as the manual fallback editor. It already supports
  guided fields and raw JSON, so accepted AI drafts should land there as
  unpublished course/theme/part/step records.
- Do not rely on current AI analytics as proof of generation quality. It
  renders fallback chart values until real prompt versions and generation logs
  exist.
- Generated parts should include safe locked/draft metadata separately from
  published step content. The UI audit found that zero-published-step parts can
  disappear from student course views, which conflicts with unlock/discovery
  workflows.

## Target Public Interfaces

Use teacher-only guarded endpoints for the course-content pipeline. Keep the
existing `/prompts/generate-homework`, `/prompts/diagnose`, and
`/prompts/analytics` endpoints working.

| Endpoint | Purpose | Saves Data? |
|---|---|---|
| `POST /prompts/content/theme-plan` | Generate P-01 theme structure from course, title, scope, student level, and notes. | `GenerationLog` only |
| `POST /prompts/content/theme-plan/regenerate` | Regenerate P-01 with teacher comments and prior draft. | `GenerationLog` only |
| `POST /prompts/content/part` | Generate P-02 content for one accepted/generated part. | `GenerationLog` only |
| `POST /prompts/content/part/regenerate` | Regenerate one part with teacher comments. | `GenerationLog` only |
| `POST /prompts/content/exercises` | Generate P-03 exercises for a part/step/concept. | `GenerationLog` only |
| `POST /prompts/content/skill-gate` | Generate P-04 gate checks for prerequisite concepts. | `GenerationLog` only |
| `POST /prompts/content/repair-drills` | Generate P-05 repair drills for weak concepts. | `GenerationLog` only |
| `POST /prompts/content/accept-theme` | Convert accepted theme/parts/steps into course drafts. | Creates/updates `Theme`, `CoursePart`, draft `Step` |

Default route for the new frontend page: `/teacher/ai-generator`.

## Core Data Flow

```text
Teacher input -> prompt runtime loads active PromptVersion -> AiService/fallback returns structured JSON -> GenerationLog is written -> UI shows editable draft -> teacher accepts/regenerates -> accept endpoint creates unpublished course drafts -> manual course editor fine-tunes -> teacher publishes steps explicitly
```

## Request/Response Shapes

### Theme Plan Generation

Request:

```json
{
  "courseId": "c_python",
  "themeTitle": "Об'єкти",
  "coverage": "Що повинна покрити тема",
  "studentLevel": "beginner",
  "teacherNotes": "optional comments",
  "model": "gemini-2.5-flash"
}
```

Response:

```json
{
  "generationLogId": "log-id",
  "fallbackUsed": false,
  "theme": {
    "title": "Об'єкти",
    "parts": [
      {
        "clientId": "part-1",
        "title": "Що таке об'єкт",
        "summary": "Short teacher-facing summary",
        "estimatedMinutes": 15,
        "conceptTags": [
          { "type": "new", "label": "об'єкт" },
          { "type": "review", "label": "змінна" }
        ],
        "stepPattern": ["EXPLANATION", "EXAMPLE", "PRACTICE", "CHECKPOINT"],
        "needsSkillGate": false,
        "status": "draft"
      }
    ]
  }
}
```

### Part Content Generation

Response part shape:

```json
{
  "generationLogId": "log-id",
  "fallbackUsed": false,
  "part": {
    "clientId": "part-1",
    "title": "Створення об'єктів",
    "steps": [
      {
        "type": "EXPLANATION",
        "content": {
          "text": "Teacher-reviewed explanation",
          "code": "const user = {...};",
          "codeLabel": "runnable"
        },
        "exercise": null,
        "published": false
      },
      {
        "type": "PRACTICE",
        "content": { "text": "Task text" },
        "exercise": {
          "language": "javascript",
          "starterCode": "const user = {\\n  \\n};",
          "assertions": [
            { "type": "includes", "value": "name", "message": "Додай поле name" }
          ],
          "expectedOutput": "",
          "hints": ["Small hint"],
          "solution": "const user = { name: 'Маша' };",
          "layer": "B",
          "difficulty": "complete",
          "concept": "object-fields"
        },
        "published": false
      }
    ]
  }
}
```

### Accept Theme

Request:

```json
{
  "courseId": "c_python",
  "themeTitle": "Об'єкти",
  "generationLogIds": ["log-1", "log-2"],
  "parts": [
    {
      "title": "Створення об'єктів",
      "steps": []
    }
  ]
}
```

Response:

```json
{
  "themeId": "theme-id",
  "partIds": ["part-id"],
  "stepIds": ["step-id"],
  "published": false
}
```

## Implementation Slices

### Slice 1: Prompt Runtime And Logging Foundation

- Add a backend prompt runtime inside `prompts` that:
  - loads active `PromptVersion` by template name/code;
  - interpolates named placeholders;
  - calls `AiService.generateJson` or `generateText`;
  - writes `GenerationLog` for success and fallback output.
- Extend `GenerationLog` if needed to capture model, config, template identity,
  teacher input, output, fallback flag, and teacher edit/approval metadata.
- Seed active prompt templates/versions for:
  - P-01 theme plan generation;
  - P-02 part content generation;
  - P-03 exercise generation;
  - P-04 skill gate generation;
  - P-05 repair drill generation.
- Keep existing fallback behavior: if Gemini key is missing or the call fails,
  return a valid teacher-editable draft and log that fallback was used.

### Slice 2: Teacher-Only AI Content Endpoints

- Add teacher-only endpoints under `prompts` or a small content-generation
  controller for:
  - generate theme plan;
  - regenerate theme plan with teacher comments;
  - generate part content for one accepted part;
  - regenerate one part with teacher comments;
  - generate exercises/skill gates/repair drills as scoped helpers.
- Responses should be structured JSON matching existing course data concepts:
  course id, theme title, parts, step drafts, concept tags, estimated minutes,
  difficulty/layer metadata, and generation log id.
- Do not publish generated content to students from these endpoints.

### Slice 3: Draft Persistence Into Existing Course Model

- Add a teacher-only "accept generated structure" flow that creates or updates:
  - `Theme`;
  - `CoursePart`;
  - draft `Step` records with `published: false`.
- Extend schema with nullable `generationLogId` on `Theme`, `CoursePart`, and
  `Step` only if direct traceability is needed for all generated levels. For
  the first slice, at minimum add `generationLogId` to `Step` because student
  outcomes are tied to steps.
- Preserve the manual editor as fallback and fine-tuning surface.

### Slice 4: AI Generator UI

- Add a teacher route for AI generation, for example `/teacher/ai-generator`.
- Build the screen from `pages/ai-generator-v2-split.html`:
  - course selector;
  - new theme name;
  - coverage/scope notes;
  - student level;
  - optional AI notes;
  - model/prompt badge;
  - split output tabs for structure, part content, and preview;
  - per-part accept/edit/regenerate controls;
  - global regeneration comment box;
  - save as draft / save and generate content actions.
- Borrow only the concept tag idea/styling from
  `pages/ai-generator-v1-wizard.html`.
- Show loading, fallback, validation, error, saved, accepted, and draft states.

### Slice 5: Course Editor Integration

- Add "Generate with AI" actions to the existing course editor:
  - generate step;
  - generate whole part;
  - regenerate selected step with comments.
- Generated content lands in the existing guided editor fields before saving,
  or creates draft records with `published: false`.
- Keep teacher review/edit/save/publish explicit.

## Data And Contract Notes

- Store generated steps as existing `Step.contentJson` and `Step.exerciseJson`
  JSON strings to preserve the current manual editor and learning screen.
- Default all generated `Step.published` values to `false`.
- Never call existing course creation endpoints from the browser repeatedly to
  accept generated drafts; use a single accept endpoint so backend can create
  theme/parts/steps transactionally.
- P-01 theme plan output should include parts, concept tags, step pattern,
  estimated duration, and whether a gate is recommended.
- P-02 part content output should include explanation/example/practice/checkpoint
  steps with runnable/broken/workspace code labels where applicable.
- P-03 exercise output should include starter code, expected output/assertions,
  hints, solution, layer, difficulty, and concept.
- P-04 skill gate output should include 3-5 tiny prerequisite checks and repair
  trigger metadata.
- P-05 repair drill output should include 5 short targeted drills and a return
  target to the original part/step.
- All generated records remain drafts until teacher publishes.

## Tests And Browser Verification

- API typecheck and web typecheck must pass.
- Add API tests or smoke coverage for:
  - student cannot call AI content generation endpoints;
  - teacher can generate P-01 fallback draft without Gemini key;
  - generation writes a `GenerationLog`;
  - accepted AI output creates draft unpublished steps.
- Add Playwright coverage for:
  - teacher opens AI generator page;
  - generates a theme structure;
  - regenerates with comment;
  - accepts/saves drafts;
  - generated draft appears in course editor;
  - student cannot see unpublished generated steps.
- Browser-check the selected AI generator route against desktop and narrow
  viewport after implementation.

## Acceptance Criteria

- Teacher can create a new theme structure through AI/fallback without touching
  JSON manually.
- Teacher can regenerate globally or per part with comments.
- Teacher can save accepted generated output as course drafts.
- Students cannot access generated content until steps are explicitly published.
- Every generation call records prompt version, input, output, model/fallback
  status, and generation log id.
- The UI follows `ai-generator-v2-split.html` and does not implement the wizard
  variant.

## Implementation Defaults

- Start with P-01 and P-02 as the first coding slice, then add P-03/P-04/P-05.
- Keep prompt management backend-seeded for v1; teacher prompt editing can wait.
- Prefer existing `Course`, `Theme`, `CoursePart`, and `Step` tables for drafts
  instead of adding a separate generated-content staging model unless schema
  pressure becomes obvious during implementation.
- Use fallback drafts whenever AI config is missing so teaching is never blocked.
