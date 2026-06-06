# Course Editor Upgrade Design

## Date

2026-06-06

## Status

Draft direction for Slice 4 implementation planning.

## Goal

Upgrade the teacher course editor to match `pages/course-editor.html` and make
AI-generated draft content practical to inspect, edit, reorder, duplicate, and
publish.

## Source Of Truth

Product direction comes from `idea.txt`, `AGENTS.md`,
`pages/course-editor.html`, `pages/styles.css`, and the slice roadmap in
`docs/superpowers/specs/2026-06-06-ai-pipeline-slice-roadmap.md`.

## Prerequisite

This slice assumes Slice 1 route migration exists:

```text
/teacher/courses/:courseId/edit
```

It becomes most useful after Slice 3 has saved generated steps as unpublished
drafts. The editor must still work with manually-created content.

## Product Behavior

The teacher opens:

```text
/teacher/courses/:courseId/edit
```

The first screen is the editor, not a marketing page. It has:

- a left tree sidebar with course, themes, parts, and steps;
- a right editor panel for the selected course/theme/part/step;
- breadcrumb showing current selection;
- visual guided editor mode and JSON editor mode;
- step type segmented control;
- draft/published status control;
- AI action bar scoped to the selected course/theme/part/step;
- save states and inline errors.

The editor should feel dense and operational. It should preserve the existing
manual CRUD behavior while making generated drafts easy to polish.

## Navigation And Links

Primary links:

- `/teacher/courses/:courseId` -> `Редагувати контент`;
- `/teacher/courses/:courseId/edit` tree item -> selected entity;
- selected course/theme/part/step AI action -> most specific generator route;
- after saving generated drafts in Slice 3 -> back to
  `/teacher/courses/:courseId/edit`.

Do not use query params for main course identity.

## Editor Tree

The tree sidebar shows:

- course header and create controls;
- themes ordered by `Theme.order`;
- parts ordered by `CoursePart.order`;
- steps ordered by `Step.order`;
- draft/published badges for steps;
- step type dots matching the design;
- active selection state.

The tree must not resize when step labels change. Long titles truncate in the
tree but remain fully editable in the panel.

## Guided Step Editor

The guided mode writes to the existing `Step.contentJson` and
`Step.exerciseJson` fields. It exposes structured controls for:

- title;
- instructions/text;
- code snippets with required label:
  `runnable`, `broken-example`, `idea-sketch`, or `workspace`;
- concept tags;
- difficulty ladder level 1-8;
- layer A/B/C;
- checkpoint question/options/answer/explanation;
- practice starter code;
- expected output;
- assertion rows;
- hints;
- solution;
- published toggle.

JSON mode remains available for advanced fixes. Switching from guided to JSON
serializes the guided state. Switching from JSON to guided parses valid JSON and
shows a clear error when parsing fails.

## Edit Controls

This slice implements safe step-level controls:

- duplicate step;
- move step up/down inside the same part;
- delete unpublished step after confirmation;
- publish/unpublish one step.

Deleting published steps is blocked in this slice. Deleting themes/parts is
reserved for a separate content governance decision because it can affect
student progress.

## Backend Behavior

Existing course/theme/part/step create and update endpoints remain.

Add teacher-only endpoints:

```text
POST /courses/steps/:stepId/duplicate
PATCH /courses/steps/:stepId/move
DELETE /courses/steps/:stepId
```

Rules:

- duplicated steps are always saved as `published: false`;
- moving uses compact integer order within one part;
- deleting is allowed only when `published: false`;
- `CoursePart.stepsCount` is recalculated after duplicate/delete.

## UI Design

Use `pages/course-editor.html` as the target:

- two-column layout;
- sticky tree sidebar;
- editor card and guided sections;
- mini dark code editor;
- assertion rows;
- publish toggle;
- visual/JSON mode toggle;
- AI action bar;
- responsive single-column behavior below 900px.

Keep text Ukrainian. Use existing CSS variables and avoid a new visual theme.

## Non-Goals

- Do not build analytics.
- Do not implement theme/part deletion.
- Do not add collaborative editing.
- Do not rewrite the student learning screen.
- Do not auto-publish AI-generated content.

## Verification Expectations

- `/teacher/courses/:courseId/edit` loads course tree from real API data.
- Teacher can select a step and edit guided fields.
- Saved guided fields persist through reload.
- JSON mode still allows direct `contentJson` and `exerciseJson` editing.
- Teacher can duplicate, move, and delete an unpublished step.
- Teacher cannot delete a published step.
- AI action bar links to the correct scoped generator route.
- Student cannot access editor routes or step mutation endpoints.
- UI does not overflow at desktop or mobile widths.
