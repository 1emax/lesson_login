# Course Area Route Design

## Date

2026-06-06

## Status

Draft for user review. This is a design/navigation spec, not an implementation
plan.

## Source Of Truth

Product direction comes first from `idea.txt`, `AGENTS.md`, and the HTML
designs in `pages/`. Current code, audits, and coverage maps are implementation
evidence only; they can be wrong or incomplete when they conflict with the
product vision.

## Product Decision

`/teacher/courses` should not be only a content editor. It should become the
teacher's course area.

The course editor remains important, but it is one action inside the course
area. The primary course page should help the teacher answer:

- What is happening in this course now?
- Which groups are using this course?
- Which students are active, stuck, fast, or falling behind?
- Which course concepts are strong or weak across groups?
- Where should I edit content or generate more content with AI?

## Route Model

```text
/teacher/courses
  Course hub/list. Shows courses, quick stats, create course, and entry points.

/teacher/courses/:courseId
  Course overview page. Shows course-wide summary and grouped student progress.

/teacher/courses/:courseId/groups/:groupId
  Focused group-in-course view. Optional for v1 if tabs on the overview are
  enough, but this route is reserved for deep links.

/teacher/courses/:courseId/edit
  Course content editor. Replaces the current meaning of /teacher/courses as
  "the editor".

/teacher/ai-generator
  Generic AI generator entry with course picker.

/teacher/courses/:courseId/generate
  AI generator scoped to a selected course.

/teacher/courses/:courseId/themes/:themeId/generate
  AI generator scoped to a course theme.

/teacher/courses/:courseId/themes/:themeId/parts/:partId/generate
  AI generator scoped to one course part or step-generation workflow.
```

Scoped AI generation uses path parameters instead of query parameters. Query
parameters may still be used later for UI state such as selected tab, return
path, or temporary filters, but not as the main course identity.

## Course Hub

`/teacher/courses` is the teacher's course list.

It should show each course with:

- title, icon, description;
- number of groups assigned to the course;
- number of students across those groups;
- average progress;
- recent activity timestamp;
- draft/published content signal;
- actions: open overview, edit content, generate with AI.

Topbar `Курси` should link here.

## Course Overview

`/teacher/courses/:courseId` is a course command page, not an editor.

Top section:

- course title/icon/description;
- assigned groups count;
- total active students;
- average course progress;
- recent active group;
- weak concepts or parts needing attention;
- draft content warning if unpublished content exists.

Primary actions:

- `Редагувати контент` -> `/teacher/courses/:courseId/edit`;
- `Згенерувати з AI` -> `/teacher/courses/:courseId/generate`;
- `Домашнє` -> existing homework flow, ideally prefilled by course/group when
  a group filter is selected;
- `Почати урок` -> group lesson route when a single group is selected.

## Group Tabs And Filters

The overview shows course-wide summary first, then group tabs/filters.

Groups are limited to groups whose `Group.courseId` equals the selected
`courseId`. The product model remains one course per group.

Group order is by recent student activity, newest first. Activity should be
computed from the latest meaningful student event in that group for the course,
for example:

- lesson presence updates;
- step submissions;
- completed step or part progress;
- help requests;
- homework submissions.

Fallback order can use latest lesson date, then group name.

Default filters:

- `Усі групи`;
- one tab per assigned group, ordered by recent activity;
- optional quick filters: `Є проблеми`, `Активні`, `Завершили курс`.

`Завершили курс` is computed from current group progress in this one-course
group model. No course-history model is required for this design.

## Skill And Progress Map

The course overview should include a table similar to the teacher dashboard's
`Карта навичок`, but scoped to the selected course:

```text
Карта навичок - Python
```

Rows:

- students, grouped or filterable by group;
- student name/avatar;
- group name;
- current part;
- last activity;
- state such as exploring, stuck, blocked, fast, fragile success, silent idle.

Columns:

- course concepts, skills, themes, or parts depending on available data;
- status cells for strong/medium/weak/not-started/locked;
- recent error/help markers where useful.

The table should be dense and operational like the existing dashboard, not a
marketing-style report.

## Course Editor

`/teacher/courses/:courseId/edit` is the content editor surface.

It should use `pages/course-editor.html` as the design target:

- tree sidebar for courses/themes/parts/steps;
- visual and JSON editor modes;
- step type controls;
- guided sections for task content, code, checks, hints, solution;
- publish/draft controls;
- scoped AI action bar;
- save/cancel and later delete/duplicate/move controls.

The current editor can be migrated here gradually. The first route move should
preserve working manual CRUD before adding richer design parity.

## AI Generator

AI generation has two entry types:

- generic entry: `/teacher/ai-generator`;
- scoped course/theme/part entries under `/teacher/courses/:courseId/...`.

The UI should still follow `pages/ai-generator-v2-split.html`:

- left input/config panel;
- course selector;
- theme title and coverage notes;
- student level and teacher notes;
- existing course themes;
- model/prompt version selector;
- generated structure/content/preview tabs;
- accept/edit/regenerate controls;
- save accepted generated content as course drafts.

All generated content must be saved as unpublished drafts. Students see it only
after teacher review and publish.

## AI Variant Generation Behavior

When the teacher starts a new AI generation run, the default behavior is to
generate three separate variants.

Rules:

- the three variants are three separate AI requests, not one request asking for
  three options;
- requests run sequentially by default;
- the default pause between variant requests is 10 seconds;
- variant count and pause duration must be visible settings that the teacher can
  change before starting a generation run;
- regeneration from an existing result creates one new variant by default;
- regeneration can still use teacher comments, but it should not automatically
  create three more variants unless the teacher changes the setting;
- additional generation appends variants to the same comparison set instead of
  replacing old ones;
- no generated variant is overwritten or deleted silently;
- current and old variants remain available for comparison, even after newer
  variants are generated;
- accepting a variant stores which variant was accepted and whether the teacher
  edited it before saving to course drafts.

The review UI should let the teacher switch between variants in the current
generation set and older generation sets. A compact variant switcher is enough
for v1, for example:

```text
Варіант 1 | Варіант 2 | Варіант 3 | + Згенерувати ще
```

Each variant should show enough provenance to support trust and later analytics:

- prompt template and prompt version;
- model;
- generation time;
- teacher comments used for the request;
- status: generated, accepted, rejected, edited, saved to draft;
- link to the underlying generation log.

## Navigation Rules

- Topbar `Курси` -> `/teacher/courses`.
- Dashboard quick action `Редагувати контент` should go to the course hub until
  a specific course is selected; course cards then expose edit links.
- Dashboard quick action `AI Генерація` -> `/teacher/ai-generator`.
- Course hub course card `Відкрити` -> `/teacher/courses/:courseId`.
- Course overview `Редагувати контент` -> `/teacher/courses/:courseId/edit`.
- Course overview `Згенерувати з AI` -> `/teacher/courses/:courseId/generate`.
- Course editor AI buttons link to the most specific scoped generator route
  available for the selected course/theme/part.

## Backend Data Needs

The course overview needs a teacher-only API that can return:

- course metadata;
- groups assigned to the course;
- group ordering by latest student activity;
- per-group student list;
- per-student course progress;
- skill/concept/part map cells;
- recent help/error/activity signals;
- draft/published content summary.

The AI generator also needs durable storage for generation sets and variants.
The existing `PromptTemplate`, `PromptVersion`, and `GenerationLog` direction
still applies, but the implementation must preserve variant grouping. A
generation set should group all variants created for the same teacher request,
and each variant should store its own input, output, status, parent/regenerated
from relationship when relevant, prompt version, model, and timestamps.

Keep authorization centralized with teacher guards and course service helpers.
Students must not receive this aggregated course overview data.

## Non-Goals

- Do not add a many-to-many group-course model now. Group has one course.
- Do not build course history now.
- Do not replace the live lesson dashboard.
- Do not polish AI analytics before generation logs are real.
- Do not publish generated content automatically.

## First Implementation Slice

1. Add route structure without removing working editor behavior.
2. Create `/teacher/courses` as course hub.
3. Create `/teacher/courses/:courseId` as course overview with real groups for
   that course and group tabs sorted by recent activity.
4. Move or alias current editor to `/teacher/courses/:courseId/edit`.
5. Add scoped links to `/teacher/courses/:courseId/generate`, backed initially
   by the AI generator route shell if the full generator is not ready.
6. Add AI generator state for variant count, 10-second default pause, variant
   switching, and append-only variant history before wiring full content save.
7. Keep `/teacher/courses` backward-compatible during migration if needed, but
   the final product meaning should be course hub/list.

## Verification Expectations

- Teacher can open `/teacher/courses`, select Python, and see the course
  overview.
- Course overview shows only groups assigned to the selected course.
- Group tabs are ordered by latest student activity.
- Course overview edit button opens `/teacher/courses/:courseId/edit`.
- AI button opens a path-based scoped generator route, not a query-param route.
- A new AI generation run creates three stored variants by default.
- The default pause between those variant requests is 10 seconds and can be
  changed in the UI.
- Regenerating one result creates one additional stored variant by default.
- Older variants remain switchable after additional variants are generated.
- Student users cannot access any teacher course overview/editor/generator route.
