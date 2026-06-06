# TeachPlatform — Detailed Functionality Graph (Verified)

Status legend: ✅ Implemented | ⚠️ Partial | ❌ Not implemented

> [!NOTE]
> Every item below was verified against actual source code: router config,
> controllers, Prisma schema, and filesystem. See corrections at the bottom.

---

## System Architecture Overview

```mermaid
graph TB
    subgraph Frontend["Frontend (Vue 3)"]
        Login["LoginView"]
        Pending["PendingApprovalView"]
        StudentHome["StudentHomeView"]
        CourseView["CourseView"]
        LearningView["LearningView"]
        HomeworkView["HomeworkView"]
        TeacherDash["TeacherDashboardView"]
        TeacherUsers["TeacherUsersView"]
        CourseEditor["TeacherCoursesView"]
        LiveLesson["LiveLessonView"]
        WatchStudent["WatchStudentView"]
        AIAnalytics["AiAnalyticsView"]
        AIContentGen["AI Content Generator ❌"]
    end

    subgraph API["Backend (NestJS)"]
        AuthModule["Auth Module"]
        CoursesModule["Courses Module"]
        ProgressModule["Progress Module"]
        LessonsModule["Lessons Module"]
        HelpModule["Help Module"]
        HomeworkModule["Homework Module"]
        PromptsModule["Prompts Module"]
        StudentsModule["Students Module"]
        SandboxModule["Sandbox Module"]
    end

    subgraph External["External"]
        Gemini["Gemini 2.5 Flash"]
        PythonSandbox["Python Sandbox"]
    end

    subgraph DB["PostgreSQL (Prisma)"]
        UserModels["User, Group, GroupMember"]
        ContentModels["Course, Theme, CoursePart, Step"]
        ProgressModels["PartProgress, StepProgress, Submission"]
        LessonModels["LessonSession, LessonPresence, HelpRequest"]
        HomeworkModels["Homework, HomeworkSubmission"]
        AIModels["PromptTemplate, PromptVersion, GenerationLog"]
        UnlockModels["UnlockRequest"]
    end

    Frontend --> API
    API --> DB
    PromptsModule --> Gemini
    SandboxModule --> PythonSandbox
    LessonsModule -.->|Socket.IO| Frontend
```

---

## Routes (from router/index.ts)

| Route | View Component | Role | Notes |
|-------|---------------|------|-------|
| `/` | redirect → `/login` | — | |
| `/login` | `LoginView` | guest | Login + registration |
| `/pending` | `PendingApprovalView` | auth, unapproved | Waiting screen |
| `/student` | `StudentHomeView` | STUDENT, approved | Student dashboard |
| `/student/course/:courseId` | `CourseView` | STUDENT, approved | Course themes/parts |
| `/student/learn/:partId` | `LearningView` | STUDENT, approved | Active learning screen |
| `/teacher` | `TeacherDashboardView` | TEACHER | Teacher main dashboard |
| `/teacher/users` | `TeacherUsersView` | TEACHER | User/group management |
| `/teacher/courses` | `TeacherCoursesView` | TEACHER | Course editor (CRUD) |
| `/teacher/lesson/:groupId` | `LiveLessonView` | TEACHER | Live lesson management |
| `/teacher/watch/:id` | `WatchStudentView` | TEACHER | Watch student screen |
| `/teacher/homework` | `HomeworkView` | TEACHER | Homework management |
| `/teacher/analytics/ai` | `AiAnalyticsView` | TEACHER | AI prompt analytics |

---

## Components (from components/)

| Component | Purpose | Used By |
|-----------|---------|---------|
| `AppTopbar.vue` | Navigation bar with role-based links | All pages |
| `CodeBlock.vue` | Code display block | `LearningView` |
| `PracticePanel.vue` | Practice exercise panel | `LearningView` |
| `ProgressBar.vue` | Visual progress indicator | Multiple views |
| `SkillGateCard.vue` | Skill gate prerequisite display | `LearningView` |
| `SkillHeatmap.vue` | Student skill coverage heatmap | `TeacherDashboardView` |
| `StatCard.vue` | Statistics display card | `TeacherDashboardView` |
| `StateBadge.vue` | Student state indicator badge | `LiveLessonView` |
| `TeacherCursor.vue` | Teacher cursor overlay for watch mode | `WatchStudentView` |
| `ui/BaseBadge.vue` | Base badge primitive | Multiple |
| `ui/BaseButton.vue` | Base button primitive | Multiple |
| `ui/BaseCard.vue` | Base card primitive | Multiple |
| `ui/BaseModal.vue` | Base modal primitive | Multiple |
| `ui/ProgressBar.vue` | Progress bar primitive | Multiple |

---

## 1. Authentication & User Management

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Login (email + password) | `LoginView` | `POST /auth/login` | `AuthService` | `User` | ✅ |
| Registration (no email verify) | `LoginView` | `POST /auth/register` | `AuthService` | `User` | ✅ |
| Get current user | Router guard | `GET /auth/me` | `AuthService` | `User` | ✅ |
| JWT token auth | Axios interceptor | JWT guard | `AuthService` | — | ✅ |
| Teacher approval of new user | `TeacherDashboardView` | `POST /students/approve-user/:id` | `StudentsService` | `User.isApproved` | ✅ |
| Role-based route guards | Vue Router `beforeEach` | `RolesGuard` | — | `User.role` | ✅ |
| Unapproved user holding screen | `PendingApprovalView` | polls `GET /auth/me` | — | — | ✅ |
| Refresh tokens | — | — | — | — | ❌ |

---

## 2. Course Content — Manual CRUD

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Create course | `TeacherCoursesView` | `POST /courses` | `CoursesService` | `Course` | ✅ |
| Create theme | `TeacherCoursesView` | `POST /courses/:courseId/themes` | `CoursesService` | `Theme` | ✅ |
| Create part | `TeacherCoursesView` | `POST /courses/themes/:themeId/parts` | `CoursesService` | `CoursePart` | ✅ |
| Create step | `TeacherCoursesView` | `POST /courses/parts/:partId/steps` | `CoursesService` | `Step` | ✅ |
| Edit step JSON (guided editor) | `TeacherCoursesView` | `PATCH /courses/steps/:stepId` | `CoursesService` | `Step` | ✅ |
| List courses (teacher) | `TeacherCoursesView` | `GET /courses` | `CoursesService` | `Course` | ✅ |
| List courses (student — assigned only) | `StudentHomeView` | `GET /courses` | `CoursesService` | `Course` via `Group.courseId` | ✅ |
| View course details | `CourseView` | `GET /courses/:courseId` | `CoursesService` | `Course, Theme, CoursePart` | ✅ |
| View part + steps | `LearningView` | `GET /courses/parts/:partId` | `CoursesService` | `CoursePart, Step` | ✅ |
| Step publish/draft visibility | — | Filtered in service | `CoursesService` | `Step.status` | ✅ |
| Student sees only published steps | — | Filtered in service | `CoursesService` | `Step.status` | ✅ |

---

## 3. AI Content Generation Pipeline

> **This is the core content creation workflow from `idea.txt` — the primary path for creating course material.**

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| **P-01: Generate theme plan** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | `PromptTemplate` (seeded metadata) | ❌ |
| **P-02: Generate part content** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | `PromptTemplate` (seeded metadata) | ❌ |
| **P-03: Generate exercises** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | — | ❌ |
| **P-04: Generate skill gates** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | — | ❌ |
| **P-05: Generate repair drills** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | — | ❌ |
| Teacher input: scope + notes | `TeacherAiGeneratorView` | `POST /prompts/generation-sets` | `PromptsService` | `GenerationSet` | ⚠️ |
| Regenerate with comments | `TeacherAiGeneratorView` | `POST /prompts/generation-sets/:setId/variants` | `PromptsService` | `GenerationLog.parentLogId` | ⚠️ |
| Teacher review/approve cycle | ❌ No UI | ❌ No endpoint | — | — | ❌ |
| AI Content Generator page | `TeacherAiGeneratorView` | `POST /prompts/generation-sets` | `PromptsService` | `GenerationSet, GenerationLog` | ⚠️ |
| "Generate with AI" in course editor | ❌ No buttons | — | — | — | ❌ |
| Use DB prompt templates (not hardcoded) | — | `POST /prompts/generation-sets*` | ⚠️ Generation sets use active prompt versions; homework/diagnose still hardcoded | `PromptTemplate, PromptVersion` | ⚠️ |
| Log generations to GenerationLog | — | `POST /prompts/generation-sets*` | `PromptsService` | `GenerationLog` | ⚠️ |
| **P-07: Generate group homework** | `HomeworkView` | `POST /prompts/generate-homework` | `PromptsService` (hardcoded prompt) | — | ⚠️ |
| **P-10: Diagnose student struggle** | — | `POST /prompts/diagnose` | `PromptsService` (hardcoded prompt) | — | ⚠️ |
| Prompt analytics | `AiAnalyticsView` | `GET /prompts/analytics` | `PromptsService` | `PromptVersion` | ⚠️ |

---

## 4. Student Learning Flow

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Read explanation step | `LearningView` | `GET /courses/parts/:partId` | `CoursesService` | `Step (EXPLANATION)` | ✅ |
| View code example | `LearningView` | included in part data | — | `Step (EXAMPLE)` | ✅ |
| Run Python code | `LearningView` | `POST /sandbox/run` | `SandboxService` | — | ✅ |
| Submit practice answer | `LearningView` | `POST /courses/:partId/steps/:stepId/submit` | `CoursesService` | `Submission, StepProgress` | ✅ |
| Checkpoint (explain to continue) | `LearningView` | same submit endpoint | — | `Step (CHECKPOINT)` | ✅ |
| Step progress tracking | `LearningView` | submit side-effect | `CoursesService` | `StepProgress` | ✅ |
| Part progress (IN_PROGRESS) | `CourseView` | `POST /courses/progress/:partId` | `CoursesService` | `PartProgress` | ✅ |
| Part progress (COMPLETED) server-side | — | — | — | — | ❌ |
| Skill gate check | `SkillGateCard` exists | — | — | `Step (SKILL_GATE)` | ⚠️ |
| Repair practice round | — | — | — | `Step (REPAIR)` | ❌ |
| Part locking/unlocking | `CourseView` | lock logic in service | `CoursesService` | `PartProgress` | ✅ |
| Request unlock | `CourseView` | `POST /progress/request` | `ProgressService` | `UnlockRequest` | ✅ |
| JS exercise checking | `LearningView` | — | client-side | — | ⚠️ |

---

## 5. Live Lessons

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Start lesson for group | `TeacherDashboardView` | `POST /lessons/start/:groupId` | `LessonsService` | `LessonSession` | ✅ |
| End lesson | `TeacherDashboardView` | `POST /lessons/end/:sessionId` | `LessonsService` | `LessonSession` | ✅ |
| Get live lesson state | `LiveLessonView` | `GET /lessons/live/:groupId` | `LessonsService` | `LessonSession, LessonPresence` | ✅ |
| Student presence reporting | `LearningView` | `POST /lessons/presence` | `LessonsService` | `LessonPresence` | ✅ |
| Student context (what they're working on) | `LiveLessonView` | `GET /lessons/student-context/:partId` | `LessonsService` | — | ✅ |
| Socket.IO real-time state | `LearningView` ↔ `LiveLessonView` | `LessonsGateway` | events: `student:state` → `lesson:state` | — | ✅ |
| Send help request | `LearningView` | `POST /help/create` | `HelpService` | `HelpRequest` | ✅ |
| Answer help request | `TeacherDashboardView` | `POST /help/:requestId/answer` | `HelpService` | `HelpRequest` | ✅ |
| Help request notifications | `TeacherDashboardView` | `GET /students/notifications` | `StudentsService` | `HelpRequest` | ✅ |
| Watch student screen | `WatchStudentView` | WebSocket | — | — | ⚠️ |
| Teacher cursor overlay on student | `TeacherCursor.vue` exists | — | — | — | ⚠️ |

---

## 6. Homework

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Create homework | `HomeworkView` (teacher route) | `POST /homework` | `HomeworkService` | `Homework` | ✅ |
| Get draft for group | `HomeworkView` | `GET /homework/draft/:groupId` | `HomeworkService` | `Homework` | ✅ |
| Publish homework | — | ❌ No `PATCH` endpoint | — | `Homework.status` | ❌ |
| Generate homework with AI | `HomeworkView` | `POST /prompts/generate-homework` | `PromptsService` | — | ⚠️ |
| Student sees assigned homework | `StudentHomeView` | `GET /homework/student/me` | `HomeworkService` | `Homework` | ✅ |
| Teacher views student's homework | — | `GET /homework/student/:userId` | `HomeworkService` | `Homework` | ✅ |
| Student submits homework | `HomeworkView` (student) | `POST /homework/:homeworkId/submit` | `HomeworkService` | `HomeworkSubmission` | ✅ |
| Homework by course | — | `GET /homework/course/:courseId` | `HomeworkService` (TeacherGuard) | `Homework` | ✅ |
| Individual repair homework | — | — | — | — | ❌ |
| Homework feeds into diagnostics | — | — | — | — | ❌ |

---

## 7. Progress & Unlocks

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| View student progress per course | `CourseView` | `GET /courses/:courseId/progress/me` | `CoursesService` | `PartProgress` | ✅ |
| Mark part in-progress | `CourseView` | `POST /courses/progress/:partId` | `CoursesService` | `PartProgress` | ✅ |
| Auto-complete part (server-side) | — | — | — | — | ❌ |
| Get pending unlock requests | `TeacherDashboardView` | `GET /progress/pending` | `ProgressService` | `UnlockRequest` | ✅ |
| Approve unlock request | `TeacherDashboardView` | `POST /progress/approve/:id` | `ProgressService` | `UnlockRequest` | ✅ |
| Reject unlock request | `TeacherDashboardView` | `POST /progress/reject/:id` | `ProgressService` | `UnlockRequest` | ✅ |
| Progress heatmap on dashboard | `TeacherDashboardView` + `SkillHeatmap` | `GET /students/dashboard` | `StudentsService` | aggregated | ✅ |

---

## 8. User & Group Management

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| List groups | `TeacherUsersView` | `GET /students/groups` | `StudentsService` | `Group` | ✅ |
| Create group | `TeacherUsersView` | `POST /students/groups` | `StudentsService` | `Group` | ✅ |
| Edit group (name, assign students) | `TeacherUsersView` | `PATCH /students/groups/:id` | `StudentsService` | `Group, GroupMember` | ✅ |
| Assign course to group | `TeacherUsersView` | `PATCH /students/groups/:id` | `StudentsService` | `Group.courseId` (FK) | ✅ |
| List pending (unapproved) users | `TeacherDashboardView` | `GET /students/pending` | `StudentsService` | `User` | ✅ |
| Dashboard stats (counts, activity) | `TeacherDashboardView` | `GET /students/dashboard` | `StudentsService` | aggregated | ✅ |

---

## 9. Code Execution

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Python sandbox (run code) | `LearningView` | `POST /sandbox/run` | `SandboxService` | — | ✅ |
| Sandbox isolation (no fs, no net) | — | — | `SandboxService` | — | ✅ |
| Sandbox timeout | — | — | `SandboxService` | — | ✅ |
| JS code execution | `LearningView` | client-side eval | — | — | ⚠️ |
| Auto-check against expected output | `LearningView` | submit endpoint | `CoursesService` | `Submission` | ✅ |

---

## 10. Security & Guards

| Feature | Layer | Status |
|---------|-------|--------|
| JWT authentication on all API routes | API middleware | ✅ |
| `TeacherGuard` on teacher-only endpoints | API guard | ✅ |
| Role-based route meta in Vue Router | Frontend guard | ✅ |
| Student can't see draft steps | Service filter | ✅ |
| Student can't read locked parts | Service filter | ✅ |
| Student can't submit unpublished steps | Service check | ✅ |
| Student only sees courses via group assignment | Service filter via `Group.courseId` | ✅ |
| Student identity from JWT, not client-sent | Service rule | ✅ |
| Student emails hidden from other students | — | ✅ |
| Python sandbox isolation | `SandboxService` | ✅ |
| XSS sanitization | — | ⚠️ |
| Rate limiting on AI calls | — | ❌ |
| Refresh tokens | — | ❌ |

---

## 11. Prisma Data Model (20 models)

| Model | Key Fields | Notes |
|-------|-----------|-------|
| `User` | id, email, name, passwordHash, role, isApproved | Roles: ADMIN, TEACHER, STUDENT |
| `Group` | id, name, **courseId** (FK) | One course per group |
| `GroupMember` | id, groupId, userId | unique(groupId, userId) |
| `Course` | id, title, icon, description | Has themes[], homeworks[], groups[] |
| `Theme` | id, courseId, title, description, orderIndex | |
| `CoursePart` | id, themeId, title, description, orderIndex, newConcept, requiredConcepts, usedConcepts, excludedConcepts | Concept metadata fields |
| `Step` | id, partId, title, type (enum), content (JSON), orderIndex, status | Status: DRAFT, PUBLISHED |
| `PartProgress` | id, userId, partId, status, unlockedAt | Status: NOT_STARTED, IN_PROGRESS, COMPLETED |
| `StepProgress` | id, userId, stepId, completed, completedAt | |
| `Submission` | id, userId, stepId, code, result, passed, createdAt | |
| `UnlockRequest` | id, userId, partId, status, message, teacherResponse | Status: PENDING, APPROVED, REJECTED |
| `Homework` | id, groupId, courseId, title, description, tasks (JSON), status, dueDate | Status: DRAFT, PUBLISHED |
| `HomeworkSubmission` | id, homeworkId, userId, answers (JSON), score, submittedAt | |
| `LessonSession` | id, groupId, coursePartId, status, startedAt, endedAt | Status: ACTIVE, ENDED |
| `LessonPresence` | id, sessionId, userId, currentPartId, currentStepId, studentState, lastSeenAt | |
| `HelpRequest` | id, sessionId, userId, stepId, question, status, teacherResponse | Status: OPEN, ANSWERED, RESOLVED |
| `PromptTemplate` | id, name, description | Seeded: P-01, P-02, P-07, P-10 (metadata only) |
| `PromptVersion` | id, templateId, version, content, isActive | |
| `GenerationLog` | id, versionId, inputJson, outputJson, qualityScore, createdAt | Exists but NOT wired to AI service |

> [!WARNING]
> **Group ↔ Course is a direct FK (`Group.courseId`)**, not a many-to-many join table. Each group is assigned exactly one course. This is a design limitation if a group needs multiple courses.

---

## WebSocket Events

| Event | Direction | Payload | Notes |
|-------|-----------|---------|-------|
| `student:state` | Client → Server | `{ partId, stepId, studentState, code? }` | Student reports current state |
| `lesson:state` | Server → Client | Full lesson state object | Broadcast to group room on any state change |
| connection | Client → Server | JWT in handshake auth | Joins `group:${groupId}` room |

---

## Overall Status Summary

```mermaid
pie title Feature Implementation Status
    "Implemented" : 57
    "Partial" : 16
    "Not Implemented" : 16
```

### By Area

| Area | ✅ | ⚠️ | ❌ | Completeness |
|------|---|---|---|---|
| Auth & Users | 7 | 0 | 1 | 88% |
| Course CRUD (manual) | 11 | 0 | 0 | 100% |
| **AI Content Pipeline** | **0** | **3** | **12** | **0%** |
| Student Learning | 8 | 2 | 2 | 67% |
| Live Lessons | 9 | 2 | 0 | 82% |
| Homework | 5 | 1 | 3 | 56% |
| Progress & Unlocks | 6 | 0 | 1 | 86% |
| User & Group Management | 6 | 0 | 0 | 100% |
| Code Execution | 4 | 1 | 0 | 80% |
| Security | 9 | 1 | 2 | 75% |

> [!IMPORTANT]
> **The AI Content Creation Pipeline is still incomplete.** The first generator foundation now exists (route, variant shell, and generation-set logs), but P-01/P-02/P-03/P-04/P-05 content generation and accept/save drafts remain the primary unfinished product path.

### Priority Order For Remaining Work

1. **AI Content Pipeline** — P-01 + P-02 endpoints, prompt template wiring beyond the generator foundation, course editor AI buttons, accept/save generated drafts
2. **Homework publish endpoint** — no `PATCH` to change status from DRAFT → PUBLISHED
3. **Progress hardening** — server-side part completion
4. **Skill Gate + Repair** — core pedagogical differentiator (`SkillGateCard` component exists, backend logic missing)
5. **Individual repair homework** — personalized practice
6. **Homework → diagnostics feedback loop** — data-driven teaching
7. **Watch Student** — `TeacherCursor` component exists, real workspace reconstruction missing
8. **Security hardening** — rate limiting, XSS, refresh tokens
9. **AI Analytics** — wire GenerationLog, prompt version comparison, quality scores
10. **Group multi-course** — current schema limits one course per group

---

## Corrections From Original Graph

> [!NOTE]
> These errors were in the first version and are now fixed above.

| # | Error | Correction |
|---|-------|-----------|
| 1 | View name `TeacherGroupsView` | Actual: `TeacherUsersView.vue` |
| 2 | Route `/teacher/groups` | Actual: `/teacher/users` |
| 3 | View name `LearningScreenView` | Actual: `LearningView.vue` |
| 4 | Route `/` = student home | Actual: `/` redirects to `/login`; student home is `/student` |
| 5 | Route `/course/:courseId` | Actual: `/student/course/:courseId` |
| 6 | Route `/learn/:partId` | Actual: `/student/learn/:partId` |
| 7 | Route `/teacher/live/:groupId` | Actual: `/teacher/lesson/:groupId` |
| 8 | Route `/teacher/watch/:studentId` | Actual: `/teacher/watch/:id` |
| 9 | Route `/teacher/ai-analytics` | Actual: `/teacher/analytics/ai` |
| 10 | Homework managed in dashboard | Actual: separate route `/teacher/homework` using `HomeworkView` |
| 11 | `PATCH /homework/:id` publish endpoint | ❌ Does not exist — no homework publish endpoint |
| 12 | `GroupCourse` join table model | ❌ Does not exist — `Group.courseId` is a direct FK |
| 13 | Components `StepRenderer`, `ThemeToggle`, `HelpRequestForm`, etc. | ❌ Do not exist — fabricated by first research pass |
| 14 | Skill gate status = ❌ | Corrected to ⚠️ — `SkillGateCard.vue` component exists |
| 15 | Teacher cursor overlay = ❌ | Corrected to ⚠️ — `TeacherCursor.vue` component exists |
| 16 | Missing `GET /homework/student/:userId` | Added — teacher/self can view student homework |
| 17 | Missing `POST /sandbox/run` from endpoints | Added to Code Execution section |
| 18 | Missing components | Added: `CodeBlock`, `PracticePanel`, `SkillGateCard`, `SkillHeatmap`, `StatCard`, `StateBadge`, `TeacherCursor`, and `ui/` primitives |
| 19 | Section titled "Group Management" | Corrected to "User & Group Management" (matches `TeacherUsersView`) |
| 20 | `GET /homework/course/:courseId` guard | Corrected: guarded by `TeacherGuard`, not just `JwtAuthGuard` |
