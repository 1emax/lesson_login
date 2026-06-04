# Design Map

`../pages/` is the visual source of truth. Implemented app screens should match
the relevant HTML design closely unless the user approves a design change.

## Primary Design Files

- `../pages/styles.css` - shared visual system and theme variables.
- `../pages/login.html`
- `../pages/student-home.html`
- `../pages/course-view.html`
- `../pages/learning-screen.html`
- `../pages/teacher-dashboard.html`
- `../pages/live-lesson.html`
- `../pages/homework.html`
- `../pages/watch-student.html`
- `../pages/ai-analytics.html`
- `../pages/course-editor.html`
- `../pages/ai-generator-v2-split.html`

See `design-docs/index.md` for the screen inventory.

## New Design Decisions

- `../pages/course-editor.html` is the design source for the course editor.
- `../pages/ai-generator-v2-split.html` is the selected design source for the
  AI content generator.
- `../pages/ai-generator-v1-wizard.html` is not the target implementation
  variant. It may be used only as a reference for the concept tags shown on
  each generated part and for the tag styling idea.

## UI Principles

- Keep the operational dark glass style from `pages/styles.css`.
- Do not turn app screens into marketing pages.
- Preserve dense teacher/admin workflows and split learning layouts.
- Keep code editors dark even when light theme exists.
- Use real empty, loading, error, and success states for new workflows.
- Text must fit within cards/buttons at mobile and desktop widths.
- Avoid decorative blobs/orbs and broad unrelated restyles.
