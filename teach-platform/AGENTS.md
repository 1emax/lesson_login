# AGENTS.md - TeachPlatform Handoff

This file is the durable context for future development dialogs. Treat the
current worktree as authoritative, but start here before changing code.

## Project Root And Scope

- The project root is this directory: `teach-platform/`.
- Do not work from the parent lesson directory as if it were the app root.
- The parent file `../script.js` has been dirty during recent work and is
  unrelated to TeachPlatform. Do not stage, commit, edit, or revert it unless
  the user explicitly asks.
- Do not open `19-teacher-dashboard-implementation-plan.md` or any `20-*`
  document unless the user explicitly asks. They were excluded by the user.
- `pages/` is the visual source of truth. If a design exists in `pages/`, match
  it closely. If no design exists for a needed page, reuse the same visual
  system and interaction style. Ask before changing/removing existing design
  intent.

## Project Overview

Teaching/learning platform for a teenager coding school. One teacher (initially) manages groups and individual students learning Python and Web (front-end) development. The platform replaces an external bad one with better practice, progress tracking, adaptive difficulty, live lesson management, and AI-assisted content creation.

**Primary user:** Yevhen (teacher/admin)
**Students:** teenagers 11-16, learning coding online in groups or individually

## Product Goal

Build a finished working teaching/learning platform, not a static prototype.
The app should support real teacher/student workflows with thoughtful
interaction and useful UI for pages that do not yet have HTML designs.

Primary current use case:

- One teacher manages coding students, groups, live lessons, homework, course
  content, progress, help requests, and unlock requests.
- Students learn Python and Web/JavaScript through small steps, practice,
  checkpoints, homework, and teacher-guided repair.
- The initial dev environment should be seeded enough to teach today: two
  courses, groups, realistic students, progress, help requests, homework, live
  lesson state, and AI/logging data.

Default UI language is Ukrainian. Russian should be switchable where i18n is
implemented. Course content itself can be authored per course/group and does not
need automatic translation.

## Source Of Truth

Read in this order for fresh context:

1. `idea.txt`
2. `21-working-app-implementation-plan.md`
3. `pages/*.html` and `pages/styles.css`
4. Root docs `01-*` through `18-*`, only as needed
5. Current code in `apps/api`, `apps/web`, and `e2e`

Important design files currently present:

- `pages/login.html`
- `pages/student-home.html`
- `pages/course-view.html`
- `pages/learning-screen.html`
- `pages/teacher-dashboard.html`
- `pages/live-lesson.html`
- `pages/homework.html`
- `pages/watch-student.html`
- `pages/ai-analytics.html`
- `pages/styles.css`

Some older docs were AI-written and may contain weak or overbuilt ideas. Treat
them critically. Prefer the app goal, current code, working plan, and `pages/`
designs over stale speculation.

## Current Stack

Backend:

- NestJS, TypeScript
- Prisma with PostgreSQL
- JWT auth, no email verification
- Socket.IO gateway for live lesson state
- AI model - Gemini 3.5 Flash with structured output and with fallback behavior
- Code Sandbox - Python sandbox on backend for student code execution

Frontend:

- Vue 3 Composition API, TypeScript
- Pinia
- Vue Router
- Axios API client
- Socket.IO client
- Lucide Vue icons

Deployment:

- PWA-capable (offline reading tier)

Testing:

- Playwright smoke tests under `e2e/*.smoke.spec.ts`
- Vitest specs in `apps/web/src/stores/*.spec.ts`
- API unit specs for sandbox

## Current Implemented State

The app is already a real working skeleton with several committed slices:

- Auth and route guards for teacher/student/unapproved users.
- Seeded database with teacher, demo students, two courses, groups, progress,
  submissions, unlock requests, help requests, homework, prompt logs, and active
  live lesson state.
- Student home uses real API data for courses/progress and homework.
- Course view uses real lock states and unlock requests.
- Learning screen loads real part/step data, runs code through sandbox, submits
  step progress with authenticated user identity, sends help requests, and
  emits live lesson state.
- Teacher dashboard uses real database data for stats, groups, unlock requests,
  heatmap, activity, and quick actions.
- Teacher group management supports creating/editing groups and assigning
  students/courses.
- Teacher course editor supports creating courses/themes/parts/steps and
  editing guided step JSON.
- Homework workflow supports teacher draft/publish and student submission.
- Live lesson help flow connects student help requests to teacher dashboard and
  resolution.
- Teacher API surfaces are protected by `TeacherGuard`.
- Student course/content reads are protected:
  - students only see assigned courses;
  - students only see published steps;
  - students cannot read locked/pending parts by direct API;
  - students cannot submit unpublished steps by guessed ID.

Recent relevant commits:

- `222a7b7 Hide draft lesson content from students`
- `06e0d66 Guard teacher API surfaces`
- `08dc3ef Harden learning progress identity`
- `ada08b9 Connect live lesson help flow`
- `5b74381 Harden student homework workflow`
- `e66fd3f Add editable group assignments`
- `4ee63a4 Add course content creation flow`
- `5621b1b Add guided course editor smoke`

## Known Gaps And Next Good Work

Do not claim the app is finished. Known unfinished or weak areas:

- Progress completion integrity still needs hardening. The current
  `/courses/progress/:partId` path has allowed client-sent progress states; the
  correct direction is: students may mark accessible parts `IN_PROGRESS`, but
  `COMPLETED` should only happen when all required published steps are completed
  server-side.
- Watch student is still lower priority and partly socket-state/mock-like. It
  should reconstruct real student workspace state when implemented.
- AI analytics exists but should remain lower priority than teaching loop
  correctness. Start with real generation log tables before polished charts.
- Diagnostics and repair rounds are not fully implemented.
- Competitions should wait until normal lesson/homework flow is stable.
- Some frontend strings remain hardcoded Ukrainian. Move user-facing UI toward
  real i18n keys when touching those areas, but do not do broad churn just to
  satisfy this globally.
- `apps/web/src/data/mockData.ts` and `stores/app.ts` still contain legacy mock
  data. Check whether a view actually uses them before refactoring.
- DTO validation is not complete. Add narrowly when touching risky endpoints.
- Python sandbox and JS exercise checking should keep improving, but avoid
  overbuilt judge frameworks until needed.

## Product And Methodology Principles

- KISS, DRY, SOLID, YAGNI. The user explicitly wants a simple app without huge
  abstractions or over-engineering.
- Students were struggling with fundamentals like variables, functions, and
  object creation. The platform must create faster understanding through many
  tiny active tasks, not passive reading.
- Avoid passive clicking. Important lesson steps should require prediction,
  code run, checkpoint answer, or submission before moving on.
- Use a difficulty ladder:
  1. recognize
  2. predict
  3. complete
  4. modify
  5. repair
  6. rebuild
  7. transfer
  8. explain
- Use 3-layer task design:
  - recognition
  - small edit
  - build from memory
- Homework should be framed positively as extra practice for confidence, not
  punishment.
- AI may draft content, hints, explanations, homework, and summaries, but the
  teacher must approve before publishing to students.
- If AI configuration is missing or fails, return a usable fallback draft so
  teaching is not blocked.

## Architecture Rules

- Controllers pass identity/request data; services own domain rules.
- Keep authorization centralized through guards or service helpers. Do not add
  ad hoc role checks all over components.
- Never trust client-sent `userId` for student-owned writes. Use JWT identity.
- Students must never see teacher tools, draft content, other students' private
  data, or locked content.
- Students only see published steps. Teachers see draft and published content.
- Students only see courses assigned through group membership.
- Teacher-approved publishing is required before generated content reaches
  students.
- Prefer small, scoped services/helpers over broad new frameworks.
- Add abstractions only when they remove real duplication or enforce a real
  domain invariant.
- Do not revert user changes. Work with dirty files if relevant; ignore
  unrelated dirty files.

## UI And UX Rules

- `pages/` is the visual source of truth.
- Existing style: dark glass UI, compact cards, subtle borders, emoji-style
  accents, topbars, split learning screen, dense teacher dashboard, restrained
  operational layout.
- Use the same visual system when creating pages without existing HTML design.
- Do not turn app screens into marketing/landing pages.
- Do not add feature-description text inside the app just to explain what the
  app does. Build usable controls and states.
- Use icons for actions where appropriate. Lucide Vue is available.
- Do not put UI cards inside other cards.
- Avoid decorative gradient blobs/orbs and one-note color themes.
- Text must not overflow buttons/cards at mobile or desktop widths.
- Code editors should stay dark even when light theme is active.
- For new workflows, implement real empty/loading/error/success states.

## Data Model Summary

Current Prisma models include:

- `User`, `Group`, `GroupMember`
- `Course`, `Theme`, `CoursePart`, `Step`
- `PartProgress`, `StepProgress`, `Submission`, `UnlockRequest`
- `Homework`, `HomeworkSubmission`
- `LessonSession`, `LessonPresence`, `HelpRequest`
- `PromptTemplate`, `PromptVersion`, `GenerationLog`

Main content hierarchy:

```text
Course
  Theme
    CoursePart
      Step
```

Main step types:

- `EXPLANATION`
- `EXAMPLE`
- `PRACTICE`
- `CHECKPOINT`
- `SKILL_GATE`
- `REPAIR`
- `HOMEWORK`

## Important Endpoints

Auth:

- `POST /auth/login`
- `POST /auth/register`
- `GET /auth/me`

Courses and learning:

- `GET /courses`
- `GET /courses/:courseId`
- `GET /courses/parts/:partId`
- `GET /courses/:courseId/progress/me`
- `POST /courses/progress/:partId`
- `POST /courses/:partId/steps/:stepId/submit`
- Teacher-only course/theme/part/step create/update endpoints are in
  `apps/api/src/courses/courses.controller.ts`.

Teacher and students:

- `GET /students/dashboard`
- `GET /students/groups`
- `GET /students/pending`
- `GET /students/notifications`
- `POST /students/approve-user/:id`
- `POST /students/groups`
- `PATCH /students/groups/:groupId`

Progress/unlocks:

- `GET /progress/pending`
- `POST /progress/request`
- `POST /progress/approve/:requestId`
- `POST /progress/reject/:requestId`

Live lessons/help:

- `GET /lessons/live/:groupId`
- `POST /lessons/start/:groupId`
- `POST /lessons/end/:sessionId`
- `GET /lessons/student-context/:partId`
- `POST /lessons/presence`
- `POST /help/create`
- `POST /help/:requestId/answer`

Homework:

- `POST /homework`
- `GET /homework/draft/:groupId`
- `GET /homework/course/:courseId`
- `GET /homework/student/me`
- `POST /homework/:homeworkId/submit`

AI/prompts:

- `POST /prompts/generate-homework`
- `POST /prompts/diagnose`
- `GET /prompts/analytics`

## Dev And Seed Notes

- API env lives in `apps/api/.env`.
- Teacher email is seeded from `TEACHER_EMAIL` or defaults to
  `lemaxe@gmail.com`.
- Teacher password hash is seeded from `TEACHER_PASSWORD_HASH`; test/dev
  fallbacks are visible in seed/e2e files.
- Demo student password fallback is `password123`.
- Seed command:

```bash
npx prisma db seed
```

Run it from `apps/api/` unless a script already handles cwd.

## Verification Commands

Use focused checks for the slice, then broader checks when touching shared
behavior.

Common checks from project root:

```bash
npm run typecheck --workspace apps/api
npm run typecheck --workspace apps/web
npm run build --workspace apps/web
npm run smoke
```

Focused smokes:

```bash
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
npx playwright test e2e/learning-progress.smoke.spec.ts
npx playwright test e2e/live-help.smoke.spec.ts
npx playwright test e2e/homework.smoke.spec.ts
npx playwright test e2e/teacher-courses.smoke.spec.ts
npx playwright test e2e/teacher-users.smoke.spec.ts
```

Known smoke behavior:

- Smoke tests reseed database often and can take several minutes.
- Recent full smoke result after commit `222a7b7`: `7 passed`.
- Browser visual checks are allowed when servers are running. If the in-app
  browser plugin is unavailable, Playwright fallback is acceptable; mention it.

## Git Rules

- The user has allowed git/stage/commit in the current project history, but a
  new dialog should still confirm if unsure.
- Stage only files related to the current slice.
- Do not stage parent `../script.js`.
- Do not use destructive git commands such as `git reset --hard` or
  `git checkout --` unless explicitly requested.
- Commit after tests pass when the user has allowed commits.

## Quality Bar

After each changing part, do an architecture/code-quality review:

- Does the change move the app toward the finished working platform?
- Are domain rules enforced on the backend, not only in UI?
- Are user identity and role boundaries safe?
- Is the code simpler than the alternative and free of broad premature
  abstraction?
- Did we avoid duplicating rules across components/services?
- Are tests permanent and meaningful, not temporary scripts?
- Did we verify the exact workflow touched?

Do not claim something is complete unless it is implemented, connected to real
data, and verified by current evidence.
