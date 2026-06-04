# TeachPlatform — Detailed Functionality Graph

Status legend: ✅ Implemented | ⚠️ Partial | ❌ Not implemented

---

## System Architecture Overview

```mermaid
graph TB
    subgraph Frontend["Frontend (Vue 3)"]
        Login["Login/Register"]
        StudentHome["Student Home"]
        CourseView["Course View"]
        LearningScreen["Learning Screen"]
        HomeworkStudent["Homework (Student)"]
        TeacherDash["Teacher Dashboard"]
        GroupMgmt["Group Management"]
        CourseEditor["Course Editor"]
        LiveLesson["Live Lesson"]
        WatchStudent["Watch Student"]
        AIAnalytics["AI Analytics"]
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

## 1. Authentication & User Management

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Login (email + password) | `LoginView` | `POST /auth/login` | `AuthService` | `User` | ✅ |
| Registration (no email verify) | `LoginView` | `POST /auth/register` | `AuthService` | `User` | ✅ |
| Get current user | Router guard | `GET /auth/me` | `AuthService` | `User` | ✅ |
| JWT token auth | Axios interceptor | JWT guard | `AuthService` | — | ✅ |
| Teacher approval of new user | `TeacherDashboard` | `POST /students/approve-user/:id` | `StudentsService` | `User.isApproved` | ✅ |
| Role-based route guards | Vue Router guards | `RolesGuard` | — | `User.role` | ✅ |
| Unapproved user holding screen | `PendingView` | — | — | — | ✅ |
| Refresh tokens | — | — | — | — | ❌ |

---

## 2. Course Content — Manual CRUD

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Create course | `TeacherCoursesView` | `POST /courses` | `CoursesService` | `Course` | ✅ |
| Create theme | `TeacherCoursesView` | `POST /courses/:id/themes` | `CoursesService` | `Theme` | ✅ |
| Create part | `TeacherCoursesView` | `POST /courses/themes/:id/parts` | `CoursesService` | `CoursePart` | ✅ |
| Create step | `TeacherCoursesView` | `POST /courses/parts/:id/steps` | `CoursesService` | `Step` | ✅ |
| Edit step JSON (guided editor) | `TeacherCoursesView` | `PATCH /courses/steps/:id` | `CoursesService` | `Step` | ✅ |
| List courses (teacher) | `TeacherCoursesView` | `GET /courses` | `CoursesService` | `Course` | ✅ |
| List courses (student — assigned only) | `StudentHome` | `GET /courses` | `CoursesService` | `Course + GroupMember` | ✅ |
| View course details | `CourseView` | `GET /courses/:courseId` | `CoursesService` | `Course, Theme, CoursePart` | ✅ |
| View part + steps | `LearningScreen` | `GET /courses/parts/:partId` | `CoursesService` | `CoursePart, Step` | ✅ |
| Step publish/draft visibility | — | Guards in service | `CoursesService` | `Step.status` | ✅ |
| Student sees only published steps | — | Filtered in service | `CoursesService` | `Step.status` | ✅ |

---

## 3. AI Content Generation Pipeline

> **This is the core content creation workflow from `idea.txt` — the primary path for creating course material.**

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| **P-01: Generate theme plan** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | `PromptTemplate` (seeded) | ❌ |
| **P-02: Generate part content** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | `PromptTemplate` (seeded) | ❌ |
| **P-03: Generate exercises** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | — | ❌ |
| **P-04: Generate skill gates** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | — | ❌ |
| **P-05: Generate repair drills** | ❌ No UI | ❌ No endpoint | ❌ Not implemented | — | ❌ |
| Teacher input: scope + notes | ❌ No UI | ❌ No endpoint | — | — | ❌ |
| Regenerate with comments | ❌ No UI | ❌ No endpoint | — | — | ❌ |
| Teacher review/approve cycle | ❌ No UI | ❌ No endpoint | — | — | ❌ |
| AI Content Generator page | ❌ No page | — | — | — | ❌ |
| "Generate with AI" in course editor | ❌ No buttons | — | — | — | ❌ |
| Use DB prompt templates (not hardcoded) | — | — | ❌ Uses hardcoded | `PromptTemplate, PromptVersion` | ❌ |
| Log generations to GenerationLog | — | — | ❌ Not wired | `GenerationLog` | ❌ |
| **P-07: Generate group homework** | ❌ Basic UI | `POST /prompts/generate-homework` | `PromptsService` | — | ⚠️ |
| **P-10: Diagnose student struggle** | — | `POST /prompts/diagnose` | `PromptsService` | — | ⚠️ |
| Prompt analytics | `AIAnalytics` | `GET /prompts/analytics` | `PromptsService` | `PromptVersion` | ⚠️ |

---

## 4. Student Learning Flow

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Read explanation step | `LearningScreen` | `GET /courses/parts/:partId` | `CoursesService` | `Step (EXPLANATION)` | ✅ |
| View code example | `LearningScreen` | included in part data | — | `Step (EXAMPLE)` | ✅ |
| Run Python code | `LearningScreen` | `POST /sandbox/run` | `SandboxService` | — | ✅ |
| Submit practice answer | `LearningScreen` | `POST /courses/:partId/steps/:stepId/submit` | `CoursesService` | `Submission, StepProgress` | ✅ |
| Checkpoint (explain to continue) | `LearningScreen` | same submit endpoint | — | `Step (CHECKPOINT)` | ✅ |
| Step progress tracking | `LearningScreen` | submit side-effect | `CoursesService` | `StepProgress` | ✅ |
| Part progress (IN_PROGRESS) | `CourseView` | `POST /courses/progress/:partId` | `CoursesService` | `PartProgress` | ✅ |
| Part progress (COMPLETED) server-side | — | — | — | — | ❌ |
| Skill gate check | — | — | — | `Step (SKILL_GATE)` | ❌ |
| Repair practice round | — | — | — | `Step (REPAIR)` | ❌ |
| Part locking/unlocking | `CourseView` | lock logic in service | `CoursesService` | `PartProgress` | ✅ |
| Request unlock | `CourseView` | `POST /progress/request` | `ProgressService` | `UnlockRequest` | ✅ |
| JS exercise checking | `LearningScreen` | — | client-side | — | ⚠️ |

---

## 5. Live Lessons

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Start lesson for group | `TeacherDashboard` | `POST /lessons/start/:groupId` | `LessonsService` | `LessonSession` | ✅ |
| End lesson | `TeacherDashboard` | `POST /lessons/end/:sessionId` | `LessonsService` | `LessonSession` | ✅ |
| Get live lesson state | `LiveLesson` | `GET /lessons/live/:groupId` | `LessonsService` | `LessonSession, LessonPresence` | ✅ |
| Student presence reporting | `LearningScreen` | `POST /lessons/presence` | `LessonsService` | `LessonPresence` | ✅ |
| Student context (what they're working on) | `LiveLesson` | `GET /lessons/student-context/:partId` | `LessonsService` | — | ✅ |
| Socket.IO real-time state | `LearningScreen` ↔ `LiveLesson` | WebSocket gateway | `LessonsGateway` | — | ✅ |
| Send help request | `LearningScreen` | `POST /help/create` | `HelpService` | `HelpRequest` | ✅ |
| Answer help request | `TeacherDashboard` | `POST /help/:requestId/answer` | `HelpService` | `HelpRequest` | ✅ |
| Help request notifications | `TeacherDashboard` | `GET /students/notifications` | `StudentsService` | `HelpRequest` | ✅ |
| Watch student screen (cursor mirroring) | `WatchStudent` | WebSocket | — | — | ⚠️ |
| Teacher cursor overlay on student screen | — | — | — | — | ❌ |

---

## 6. Homework

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Create homework draft | `TeacherDashboard` | `POST /homework` | `HomeworkService` | `Homework` | ✅ |
| Get homework draft for group | `TeacherDashboard` | `GET /homework/draft/:groupId` | `HomeworkService` | `Homework` | ✅ |
| Publish homework | `TeacherDashboard` | `PATCH /homework/:id` | `HomeworkService` | `Homework.status` | ✅ |
| Generate homework with AI | `TeacherDashboard` | `POST /prompts/generate-homework` | `PromptsService` | — | ⚠️ |
| Student sees assigned homework | `StudentHome` | `GET /homework/student/me` | `HomeworkService` | `Homework` | ✅ |
| Student submits homework | `HomeworkView` | `POST /homework/:homeworkId/submit` | `HomeworkService` | `HomeworkSubmission` | ✅ |
| Homework by course | — | `GET /homework/course/:courseId` | `HomeworkService` | `Homework` | ✅ |
| Individual repair homework | — | — | — | — | ❌ |
| Homework feeds into diagnostics | — | — | — | — | ❌ |

---

## 7. Progress & Unlocks

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| View student progress per course | `CourseView` | `GET /courses/:courseId/progress/me` | `CoursesService` | `PartProgress` | ✅ |
| Mark part in-progress | `CourseView` | `POST /courses/progress/:partId` | `CoursesService` | `PartProgress` | ✅ |
| Auto-complete part (server-side) | — | — | — | — | ❌ |
| Get pending unlock requests | `TeacherDashboard` | `GET /progress/pending` | `ProgressService` | `UnlockRequest` | ✅ |
| Approve unlock request | `TeacherDashboard` | `POST /progress/approve/:id` | `ProgressService` | `UnlockRequest` | ✅ |
| Reject unlock request | `TeacherDashboard` | `POST /progress/reject/:id` | `ProgressService` | `UnlockRequest` | ✅ |
| Progress heatmap on dashboard | `TeacherDashboard` | `GET /students/dashboard` | `StudentsService` | aggregated | ✅ |

---

## 8. Group & Student Management

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| List groups | `GroupManagement` | `GET /students/groups` | `StudentsService` | `Group` | ✅ |
| Create group | `GroupManagement` | `POST /students/groups` | `StudentsService` | `Group` | ✅ |
| Edit group (name, assign students) | `GroupManagement` | `PATCH /students/groups/:id` | `StudentsService` | `Group, GroupMember` | ✅ |
| Assign courses to group | `GroupManagement` | `PATCH /students/groups/:id` | `StudentsService` | group-course relation | ✅ |
| List pending (unapproved) users | `TeacherDashboard` | `GET /students/pending` | `StudentsService` | `User` | ✅ |
| Dashboard stats (counts, activity) | `TeacherDashboard` | `GET /students/dashboard` | `StudentsService` | aggregated | ✅ |

---

## 9. Code Execution

| Feature | Frontend | API | Service | DB Model | Status |
|---------|----------|-----|---------|----------|--------|
| Python sandbox (run code) | `LearningScreen` | `POST /sandbox/run` | `SandboxService` | — | ✅ |
| Sandbox isolation (no fs, no net) | — | — | `SandboxService` | — | ✅ |
| Sandbox timeout | — | — | `SandboxService` | — | ✅ |
| JS code execution | `LearningScreen` | client-side eval | — | — | ⚠️ |
| Auto-check against expected output | `LearningScreen` | submit endpoint | `CoursesService` | `Submission` | ✅ |

---

## 10. Security & Guards

| Feature | Layer | Status |
|---------|-------|--------|
| JWT authentication on all API routes | API middleware | ✅ |
| `TeacherGuard` on teacher-only endpoints | API guard | ✅ |
| `RolesGuard` for role-based access | API guard | ✅ |
| Student can't see draft steps | Service filter | ✅ |
| Student can't read locked parts | Service filter | ✅ |
| Student can't submit unpublished steps | Service check | ✅ |
| Student only sees assigned courses | Service filter | ✅ |
| Student identity from JWT, not client-sent | Service rule | ✅ |
| Student emails hidden from other students | — | ✅ |
| Python sandbox isolation | `SandboxService` | ✅ |
| XSS sanitization | — | ⚠️ |
| Rate limiting on AI calls | — | ❌ |
| Refresh tokens | — | ❌ |

---

## Overall Status Summary

```mermaid
pie title Feature Implementation Status
    "Implemented (✅)" : 58
    "Partial (⚠️)" : 10
    "Not Implemented (❌)" : 22
```

### By Area

| Area | ✅ | ⚠️ | ❌ | Completeness |
|------|---|---|---|---|
| Auth & Users | 7 | 0 | 1 | 88% |
| Course CRUD (manual) | 11 | 0 | 0 | 100% |
| **AI Content Pipeline** | **0** | **3** | **12** | **0%** |
| Student Learning | 9 | 1 | 3 | 69% |
| Live Lessons | 9 | 1 | 1 | 82% |
| Homework | 6 | 1 | 2 | 67% |
| Progress & Unlocks | 6 | 0 | 1 | 86% |
| Group Management | 6 | 0 | 0 | 100% |
| Code Execution | 4 | 1 | 0 | 80% |
| Security | 9 | 1 | 2 | 75% |

> [!IMPORTANT]
> **The AI Content Creation Pipeline (0% implemented) is the platform's primary content creation path.** The manual course editor works as a fallback, but the product vision is that teachers should NOT need to write all content manually. This is the highest-impact gap.

### Priority Order For Remaining Work

1. **AI Content Pipeline** — P-01 + P-02 endpoints, generation logging, course editor AI buttons
2. **Progress hardening** — server-side part completion
3. **Skill Gate + Repair** — core pedagogical differentiator
4. **Individual repair homework** — personalized practice
5. **Homework → diagnostics feedback loop** — data-driven teaching
6. **Watch Student** — real cursor mirroring
7. **Security hardening** — rate limiting, XSS, refresh tokens
8. **AI Analytics** — prompt version comparison, quality scores
