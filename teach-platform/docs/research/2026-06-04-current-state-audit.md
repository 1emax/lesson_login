# TeachPlatform Current-State Audit

## Date

2026-06-04

## Purpose

Map the real current state of TeachPlatform from current code, docs, designs,
seed data, tests, and browser behavior. This is a planning/research artifact,
not an implementation patch.

## Evidence Read

| Area | Evidence |
|---|---|
| Handoff/docs | `AGENTS.md`, `docs/README.md`, `21-working-app-implementation-plan.md`, `functionality-graph.md` |
| Designs | `pages/styles.css`, existing `pages/*.html`, new `pages/course-editor.html`, selected `pages/ai-generator-v2-split.html`, tag reference `pages/ai-generator-v1-wizard.html` |
| Backend | Nest controllers/services/modules under `apps/api/src`, Prisma schema, seed script |
| Frontend | Vue router, views, stores, API client under `apps/web/src` |
| Tests | Playwright smoke specs, Pinia store specs, sandbox unit specs |
| Runtime | API/web typechecks, seed, localhost Playwright route sweep |
| Detailed UI audit | `docs/research/2026-06-04-ui-functionality-correctness-audit.md` |

Restricted docs `19-*` and `20-*` were not opened.

## Baseline Verification

| Check | Result | Notes |
|---|---|---|
| `git commit` | Passed | Commit `4808158 Add harness-style docs map` created before this audit. |
| `npm run typecheck --workspace apps/api` | Passed | TypeScript API compile baseline is clean. |
| `npm run typecheck --workspace apps/web` | Passed | Vue/TS web compile baseline is clean. |
| `npx prisma db seed` from `apps/api` | Passed | Seeds known demo state for teacher, students, courses, progress, help, homework, live lesson. |
| Browser route sweep | Passed | Planned routes loaded with no console errors, failed requests, or 4xx/5xx responses. |
| Focused Playwright smokes | Passed | `api-role-boundaries`, `learning-progress`, and `teacher-courses` passed: 4 tests in 10.0m. |
| Additional workflow smokes | Passed | `homework`, `live-help`, and `teacher-users` passed: 3 tests in 8.1m. |
| Detailed Browser UI audit | Completed | Teacher/student state matrix recorded in `docs/research/2026-06-04-ui-functionality-correctness-audit.md`; screenshots saved under `test-results/browser-screenshots/teach-platform-ui-audit-*.png`. |

## Browser Routes Tested

Playwright checked the following routes against running local dev servers:

| Role | Route | Evidence |
|---|---|---|
| Anonymous | `/login` | Loaded `SkillForge` login screen, status 200. |
| Student | `/student` | Loaded `Привіт, Маша! 👋`, status 200. |
| Student | `/student/course/c_python` | Loaded `🐍 Python`, status 200. |
| Student | `/student/learn/p_python_objects` | Loaded `Створення об'єктів`, status 200. |
| Teacher | `/teacher` | Loaded `Панель вчителя`, status 200. |
| Teacher | `/teacher/users` | Loaded `👥 Учні та групи`, status 200. |
| Teacher | `/teacher/courses` | Loaded `Курси`, status 200. |
| Teacher | `/teacher/lesson/g_python_a` | Loaded live lesson surface, status 200. |
| Teacher | `/teacher/homework?groupId=g_python_a` | Loaded `📝 Генерація домашнього завдання`, status 200. |
| Teacher | `/teacher/analytics/ai` | Loaded `📊 AI Аналітика`, status 200. |

No browser console errors, failed requests, or bad HTTP responses were recorded
in that route sweep.

## App Map

| App Part | Subparts | Current State | Main Evidence | Next Direction |
|---|---|---|---|---|
| Auth/onboarding | Login, register, pending approval, role redirects | Working | `AuthController`, `AuthService`, router guards, `/login` browser route | Keep; add refresh tokens later if needed. |
| Student home | assigned courses, progress stats, homework cards | Working/partial | `StudentHomeView`, `StudentsService.getStudentProgress`, detailed UI audit | Warm state renders correctly; add loading guard for first-login false empty states. Improve diagnostics/repair signals after AI pipeline. |
| Course view | course themes, part lock states, unlock requests | Partial/risky | `CourseView`, `CoursesService`, `ProgressService`, detailed UI audit | Fix pending/locked visibility and safe locked metadata. Improve UX once progress hardening is done. |
| Learning screen | explanation/example/practice/checkpoint/gate rendering, sandbox run, submit, help | Working/partial | `LearningView`, `CoursesService.submitStep`, `SandboxService`, detailed UI audit | Full objects flow works; fix locked direct-route 403 shell. Add real gate-to-repair branching and richer exercise checks. |
| Teacher dashboard | stats, groups, heatmap, activity, unlock/help notifications | Working/partial | `TeacherDashboardView`, `StudentsService`, `/teacher` browser route | Replace HTML-string notifications and fake AI draft notification. |
| Student/group management | pending approvals, groups, student/course assignment | Working | `TeacherUsersView`, `StudentsService`, `teacher-users` smoke | Keep simple group-course assignment model. |
| Manual course editor | course/theme/part/step CRUD, guided JSON editor, publish toggle | Working/partial | `TeacherCoursesView`, `CoursesService`, `teacher-courses` smoke | Upgrade toward `pages/course-editor.html`; add AI generation actions. |
| AI generator | scoped route, variant controls, append-only generation history | Partial/foundation | `TeacherAiGeneratorView`, `/prompts/generation-sets`, `teacher-course-area` smoke, Browser check | Continue with real P-01/P-02 generation and accept/save draft workflow. |
| Live lesson | active session, presence, state counts, help, summary | Working | `LessonsService`, `LessonsGateway`, `LiveLessonView`, `live-help` smoke | Improve repair-round command and state accuracy later. |
| Watch student | workspace stream, student cursor, teacher cursor overlay | Partial | `WatchStudentView`, `watch` store, Socket.IO gateway | Keep lower priority; make durable reconstruction later. |
| Homework | draft from lesson data, edit, publish, student submit | Working/partial | `HomeworkView`, `HomeworkService`, `homework` smoke | Wire real AI generation and homework-to-diagnostics feedback. |
| AI analytics | prompt analytics view, charts, prompt version table | Partial/risky | `AiAnalyticsView`, `/prompts/analytics`, detailed UI audit | Route renders fallback/synthetic metrics until real `GenerationLog` data exists. |
| Settings/theme/i18n | light/dark, UA/RU toggle | Partial | `AppLayout`, `useTheme`, `useI18n` | Move touched hardcoded strings to i18n gradually. |

## Backend Map

| Module | Current Endpoints/Behavior | State | Notes |
|---|---|---|---|
| Auth | `/auth/login`, `/auth/register`, `/auth/me` | Working | No refresh token endpoint. |
| Courses | course list/detail, part detail, progress, submit, teacher CRUD | Working/partial | Student content visibility enforced; manual progress endpoint needs hardening. |
| Students | dashboard, pending, groups, notifications, my-progress | Working/partial | Notifications include HTML strings. |
| Progress | pending unlocks, request, approve, reject, progress reads | Working | Some teacher checks are inline instead of `TeacherGuard`. |
| Lessons | live session, start/end, student context, summary, presence | Working | Socket gateway persists student status snapshots. |
| Help | open, create, answer | Working | Help resolution smoke passes. |
| Homework | draft, create, course list, student list, submit | Working/partial | Draft logic is deterministic, not AI-generated. |
| Prompts | homework, diagnose, analytics, generation-set variant logs | Partial | Homework/diagnose still use hardcoded prompts; generation sets write `GenerationLog`; no real P-01 to P-05 content endpoints yet. |
| Sandbox | `/sandbox/run` | Dev-working | Local process execution is not production-grade isolation. |

## Frontend Route Map

| Route | Current View | Browser Result | Design Relation |
|---|---|---|---|
| `/login` | `LoginView` | Passed | Matches existing login design direction. |
| `/pending` | `PendingApprovalView` | Not in sweep | Auth guard target for unapproved students. |
| `/student` | `StudentHomeView` | Passed | Real data, close to design system. |
| `/student/course/:courseId` | `CourseView` | Passed | Real lock/progress data. |
| `/student/learn/:partId` | `LearningView` | Passed | Real part/step/sandbox/help flow. |
| `/teacher` | `TeacherDashboardView` | Passed | Real dashboard data with some rough notification/activity strings. |
| `/teacher/users` | `TeacherUsersView` | Passed | Real group/student management. |
| `/teacher/courses` | `TeacherCoursesView` | Passed | Functional editor, not yet the new `course-editor.html` design. |
| `/teacher/lesson/:groupId` | `LiveLessonView` | Passed | Real live session/help state. |
| `/teacher/watch/:id` | `WatchStudentView` | Passed in detailed UI audit | Partial socket reconstruction; placeholder without active stream. |
| `/teacher/homework` | `HomeworkView` | Passed | Real draft/publish surface. |
| `/teacher/analytics/ai` | `AiAnalyticsView` | Passed | Shell works; data not meaningful until logs exist. |
| `/teacher/ai-generator` | `TeacherAiGeneratorView` | Passed in 2026-06-06 course-area smoke and Browser check | Basic variant shell exists; not yet the full `ai-generator-v2-split.html` workflow. |

## Design Source Map

| Design | Use |
|---|---|
| `pages/course-editor.html` | Target for richer course editor layout and AI action bar. |
| `pages/ai-generator-v2-split.html` | Target for AI generator implementation. |
| `pages/ai-generator-v1-wizard.html` | Reference only for concept tags on generated parts. |
| `pages/styles.css` | Visual system source for dark glass UI, cards, badges, topbar, forms. |

## Relation Findings

### Documentation

```text
Docs -> AGENTS/docs map -> Harness docs committed as 4808158 -> future agents have a structured entry map -> next docs should build on docs/research and docs/exec-plans/active
Repo state -> git status -> ../script.js remains dirty outside TeachPlatform -> do not stage/touch -> keep ignoring it
```

### Current Data And Runtime

```text
Seed -> apps/api/prisma/seed.ts -> demo teacher, active/pending students, Python/Web courses, groups, progress, unlocks, help requests, homework, active lesson -> app is reproducible enough for a teach-today demo -> reseed before browser/test evidence
Runtime -> API/web dev servers -> API needed escalated localhost permission, web needed escalated localhost permission -> route audit was still completed against real localhost servers -> mention sandbox permission in final report
```

### Auth And Role Boundaries

```text
Auth -> AuthController/AuthService/router guards -> login, register, me, role redirects, pending screen exist -> basic auth flow is real -> keep hardening through e2e role-boundary smoke
Roles -> TeacherGuard + controller checks -> teacher-only dashboard/groups/analytics/live routes are guarded in API and frontend -> role-boundary smoke confirms selected student blocks -> keep using service-side checks for content visibility
```

### Student Learning

```text
Learning -> LearningView + CoursesService -> student can load published part, run sandbox code, submit steps, request help, emit live state -> core student lesson loop is real -> next improve exercise types and diagnostics
Progress -> CoursesService.completePartIfReady -> server-side part auto-completion exists after all published steps are complete -> older graph note saying auto-complete missing is stale/partly resolved -> update future plans to focus on blocking client-sent COMPLETED
Progress risk -> CourseStore.completePart + POST /courses/progress/:partId -> client-facing action can still send COMPLETED -> backend currently accepts any ProgressStatus after access check -> harden endpoint so students can only mark IN_PROGRESS manually
Skill gate -> StepType.SKILL_GATE + seeded steps -> rendered/checkable as a normal exercise type -> not yet full prerequisite gate with fail-to-repair branching -> implement real gate/repair orchestration later
```

### Teacher Tools

```text
Dashboard -> StudentsService + TeacherDashboardView -> stats/groups/unlocks/help/activity/heatmap come from DB -> dashboard is operational -> remaining concern is some HTML strings and an artificial AI draft notification
Notifications -> AppLayout uses v-html for backend notification text -> backend builds strings with <strong> -> current UX works but XSS boundary is weak -> future security hardening should replace markup strings with structured notification fields
Users/groups -> TeacherUsersView + StudentsService -> teacher can approve students and edit group assignments -> smoke coverage exists -> keep group-course assignment as the simple model
Course editor -> TeacherCoursesView + CoursesService -> manual CRUD and guided JSON editor work -> functional fallback exists -> new course-editor.html is richer design target and current UI is partial/design-mismatched
```

### Homework

```text
Homework -> HomeworkService/HomeworkView -> teacher can generate draft from lesson/group data, edit tasks, publish; students see assigned course homework and submit -> workflow is useful today -> AI generation is not actually wired into draft generation
Individual repair homework -> HomeworkService.buildIndividualTask -> draft can create per-student tasks from struggling students -> data shape exists -> needs stronger diagnostic source and student result feedback loop
Homework smoke -> teacher publish + student submit visible tasks -> passed -> homework workflow has current e2e evidence -> classify as working with AI-depth caveat
```

### Live Lesson And Watch

```text
Live lesson -> LessonsService/LessonsGateway/LiveLessonView -> start/end/live state/presence/help/summary are real -> browser route works -> deepen state accuracy after core AI/content work
Live help smoke -> student help request appears in live lesson + teacher resolves -> passed -> live help loop has current e2e evidence -> classify as working
Watch student -> WatchStudentView/watch store/socket gateway -> live workspace and cursor events stream over Socket.IO -> current view is live reconstruction only, not durable replay or full screen state -> keep lower priority
```

### AI Content And Analytics

```text
AI schema -> Prisma PromptTemplate/PromptVersion/GenerationSet/GenerationLog -> generation-set variants now log prompt version/model/input/output -> extend this to every AI call before analytics trust
AI service -> AiService/PromptsService -> Gemini fallback works; homework/diagnose remain hardcoded while generation-set variants use active prompt versions -> replace remaining hardcoded prompts with DB prompt versions and logs
AI generator UI -> TeacherAiGeneratorView + pages/ai-generator-v2-split.html -> scoped Vue route exists with variant count, pause, comments, tabs, single regeneration, and append-only history -> still missing real P-01/P-02 content review/acceptance workflow
AI route gap -> AppLayout + TeacherDashboardView -> /teacher/ai-generator route, topbar link, and dashboard quick action now exist -> keep /teacher/analytics/ai as separate analytics route
AI generator tags -> pages/ai-generator-v1-wizard.html -> only concept tag styling/idea should be borrowed -> do not implement wizard variant
AI analytics -> AiAnalyticsView + /prompts/analytics -> route works, but falls back to synthetic/default visual values when logs are empty -> analytics should wait until real GenerationLog data exists
```

### Security And Quality

```text
Student content access -> CoursesService -> assigned-course, published-step, locked-part checks exist -> role-boundary smoke covers selected cases -> maintain service-level checks for new AI-generated content
Focused smokes -> api-role-boundaries + learning-progress + teacher-courses -> 4 passed in 10.0m -> role boundaries, student progress identity, and guided course editor persistence have current e2e evidence -> use as implementation baseline
Additional smokes -> homework + live-help + teacher-users -> 3 passed in 8.1m -> homework, help resolution, and group assignment workflows have current e2e evidence -> use as implementation baseline
Sandbox -> SandboxService -> runs JS/Python temp files with timeout and stripped env signals -> enough for dev/demo -> not a strong production sandbox because it uses local node/python processes and temp files
XSS risk -> dashboard/notifications activity text -> backend returns strings containing <strong> markup -> audit should flag sanitization/rendering review before production
AI rate limiting -> prompts endpoints -> no rate limit found -> add before broad AI generation UI is exposed
```

## Implemented

- Auth with JWT login/register/me, student pending approval, route guards.
- Teacher dashboard with real DB-backed stats, groups, pending counts, unlocks,
  help/activity, heatmap.
- Student home, course view, learning screen, code execution, step submission,
  help request, live lesson state emission.
- Manual course/theme/part/step CRUD with guided JSON step editing.
- Student content protection for assigned courses, published steps, locked
  parts, and unpublished step submission.
- Live lesson session, presence, help request, teacher answer, summary.
- Homework draft/publish/student submission workflow.
- Prompt analytics route and view shell.
- Seeded demo data sufficient for local demos.

## Partial

- Course editor is functional but much simpler than `pages/course-editor.html`.
- Skill gate exists as a step type/exercise, not as full prerequisite
  fail-to-repair branching.
- Repair homework drafts exist, but diagnostics and feedback loops are shallow.
- Watch student streams current workspace state, but is not full durable
  workspace reconstruction.
- AI generator foundation exists, but does not yet save accepted generated
  content into course drafts.
- AI analytics loads but is not meaningful until broader real generation logs
  exist across homework/diagnose/P-01..P-05.
- i18n exists but many touched UI strings remain hardcoded.

## Missing

- AI content generation pipeline P-01 through P-05.
- Course editor "Generate with AI" integration.
- PromptTemplate/PromptVersion runtime selection for all AI calls.
- GenerationLog writes for every AI call.
- Regeneration with comments and per-part/per-step review/acceptance.
- Rate limiting for AI generation calls.
- Strong production sandboxing beyond dev local process execution.

## Risk Notes

- `POST /courses/progress/:partId` currently accepts any `ProgressStatus`;
  students should not be able to manually set `COMPLETED`.
- Backend returns some activity/notification strings with HTML markup; rendering
  paths need an XSS-oriented review.
- AI calls currently fall back cleanly but are not traceable or versioned.
- AI analytics can look more real than it is because empty logs produce default
  chart/table values.
- Current functionality graph is useful but already stale on server-side part
  completion.

## Recommended Work Order

1. AI generation foundation: prompt runtime, structured output contracts,
   `GenerationLog`, and teacher-only endpoints for P-01/P-02 first.
2. AI generator UI: implement split view from `ai-generator-v2-split.html`,
   save accepted output as course/theme/part/step drafts only.
3. Course editor AI integration: add scoped generate/regenerate buttons using
   the same backend pipeline.
4. Progress hardening: restrict manual progress endpoint and keep completion
   server-owned.
5. Skill gate/repair orchestration: make `SKILL_GATE` failure branch into
   repair drills and return to the original project step.

## Open Questions For User

- Should the first AI implementation target only P-01/P-02, or include P-03
  exercise generation in the first coding slice?
- Should generated AI content create full drafts immediately, or first live as
  a separate review object before being converted into course records?
- Should prompt templates be seeded once from code, or editable from teacher UI
  in the first AI slice?
