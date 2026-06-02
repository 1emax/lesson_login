# Teacher Dashboard Implementation Plan

## Goal

Make the teacher dashboard fully usable at:

```text
http://127.0.0.1:5173/teacher
```

The Vue route already exists in `apps/web/src/router/index.ts`, the visual reference is `pages/teacher-dashboard.html`, and the teacher login credentials are controlled by `apps/api/.env`.

The finished dashboard should not be only a static mockup. It must let the teacher log in, see real group/student/lesson data, react to help and unlock requests, start live lessons, 
create/manage core teaching records, and navigate to the next teacher workflows without broken or hard-coded actions.

## Current State

- `GET /teacher` is registered in Vue and renders `apps/web/src/views/TeacherDashboardView.vue`.
- `TeacherDashboardView.vue` already follows much of the layout from `pages/teacher-dashboard.html`.
- Dashboard data currently comes from `GET /api/students/dashboard`.
- Notifications currently come from `GET /api/students/notifications`.
- Auth uses `POST /api/auth/login`.
- Teacher email and password hash are in `apps/api/.env`.
- The API already has Prisma models for users, groups, courses, parts, progress, lesson sessions, help requests, unlock requests, submissions, homework, and prompt logs.

Important gaps:

- Most teacher endpoints are not protected by teacher-only role guards.
- The frontend mixes lowercase roles (`teacher`) and Prisma roles (`TEACHER`), so real teacher login can hide teacher nav/notifications.
- The router checks only authentication, not role authorization.
- Dashboard store uses `any`, so API/view mismatches are easy to miss.
- Several buttons are placeholders or hard-coded:
  - Start lesson always routes to `/teacher/lesson/group-python-a`.
  - AI generation routes to `/teacher/analytics`, but the registered route is `/teacher/analytics/ai`.
  - New group, manage group, reports, content editing, unlock handling, and approval handling are incomplete.
- Backend dashboard data still contains mock timeline entries.
- Activity and notification text is returned as HTML and rendered with `v-html`, which is an XSS risk.
- User-facing strings are still mostly inline instead of using i18n keys.

## Local Access And Login

Use this local stack:

```bash
docker compose up -d postgres
npm run dev:api
npm run dev:web
```

Then open:

```text
http://127.0.0.1:5173/teacher
```

If not logged in, the router should redirect to `/login`. After teacher login, it should return to `/teacher`.

Current local teacher account:

```text
email: lemaxe@gmail.com
password: LEmax56
```

The password is not stored directly in `.env`; only `TEACHER_PASSWORD_HASH` is stored. To change it:

```bash
node -e 'const bcrypt=require("bcrypt"); bcrypt.hash("new-password-here", 10).then(console.log)'
```

Replace `TEACHER_PASSWORD_HASH` in `apps/api/.env` with the generated hash, restart the API, and log in with the new password. The auth service checks the `.env` hash for the teacher account, so a DB migration is not required for the login check itself.

## Definition Of Done

The dashboard is fully working when all items below are true:

- `/teacher` is reachable only by authenticated users with role `TEACHER`.
- A non-teacher cannot open `/teacher`, call teacher dashboard APIs, approve users, start lessons, or view teacher notifications.
- Login works with `TEACHER_EMAIL` and `TEACHER_PASSWORD_HASH` from `apps/api/.env`.
- The page matches the visual structure of `pages/teacher-dashboard.html`:
  - topbar
  - warning banner
  - four stat cards
  - group cards
  - quick actions
  - skill heatmap
  - activity feed
  - notification dropdown
  - responsive mobile layout
- All dashboard data comes from the API or accepted dev seed data, not frontend mock arrays.
- The teacher can:
  - approve pending students
  - view pending unlock requests
  - approve or reject unlock requests
  - view groups
  - create a group
  - start a live lesson for the selected group
  - open the live lesson dashboard for that exact group
  - see open help requests
  - answer or resolve help requests
  - create a course draft from the quick action
  - navigate to AI analytics, homework, course/content editing, and reports without dead links
- The dashboard handles loading, empty, and error states.
- All user-facing text uses the existing i18n approach in `apps/web/src/composables/useI18n.ts`.
- No `any` is used in new dashboard code unless documented with a reason.
- Backend request bodies use DTOs and validation.
- Dashboard APIs return structured data, not HTML strings.
- Tests cover the critical auth, dashboard, and action flows.

## Implementation Order

### 1. Stabilize Auth And Roles

Backend:

- Add validation dependencies if they are still missing:

```bash
npm install class-validator class-transformer -w @teach-platform/api
```

- Add DTOs for auth:
  - `LoginDto`
  - `RegisterDto`
- Add `class-validator` validation for login/register payloads.
- Add a `RolesGuard` and `@Roles()` decorator in `apps/api/src/common`.
- Protect teacher-only routes with:

```ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('TEACHER')
```

- Apply guards to:
  - dashboard data
  - notifications
  - pending users
  - user approval
  - group create/update
  - lesson start/end
  - unlock approve/reject
  - help-request answer
  - AI generation and prompt analytics
- Make `GET /api/auth/me` return a safe user shape:

```ts
{
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'TEACHER';
  avatarInitials: string | null;
  approved: boolean;
  locale: 'uk' | 'ru';
}
```

Frontend:

- Normalize roles to uppercase in `apps/web/src/stores/auth.ts`.
- Add helpers:

```ts
const isTeacher = computed(() => user.value?.role === 'TEACHER');
const isStudent = computed(() => user.value?.role === 'STUDENT');
```

- Replace checks like `authStore.user?.role === 'teacher'` with `authStore.isTeacher`.
- Add route metadata:

```ts
meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] }
```

- Update router guard:
  - restore session first
  - redirect unauthenticated users to `/login?redirect=/teacher`
  - redirect wrong-role users to their own home page
  - after login, use the redirect query if it is allowed for that role

### 2. Create A Typed Dashboard API Contract

Prefer a clear teacher endpoint:

```text
GET /api/teacher/dashboard
GET /api/teacher/notifications
POST /api/teacher/notifications/:id/read
```

If keeping the current `students` module for speed, still expose teacher-named endpoints as wrappers so the frontend does not depend on `/students/dashboard` for a teacher screen.

Response shape:

```ts
interface TeacherDashboardResponse {
  stats: {
    totalStudents: number;
    onlineNow: number;
    openHelpRequests: number;
    lessonsThisWeek: number;
    pendingUnlocks: number;
    pendingApprovals: number;
  };
  banner: {
    pendingUnlocks: number;
    unapprovedStudents: number;
  };
  groups: TeacherGroupCard[];
  heatmap: SkillHeatmap;
  activity: DashboardActivityItem[];
}

interface TeacherGroupCard {
  id: string;
  name: string;
  courseTitle: string | null;
  currentTheme: string | null;
  currentPart: string | null;
  membersCount: number;
  onlineCount: number;
  helpNeededCount: number;
  stuckCount: number;
  lastLessonDate: string | null;
  activeSessionId: string | null;
}

interface SkillHeatmap {
  groupId: string | null;
  headers: Array<{ id: string; name: string }>;
  rows: Array<{
    id: string;
    label: string;
    cells: Array<{
      userId: string;
      status: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' | 'LOCKED' | 'NEEDS_REPAIR';
      scorePercent: number | null;
      attempts: number;
      updatedAt: string | null;
    }>;
  }>;
}

interface DashboardActivityItem {
  id: string;
  type: 'HELP_REQUEST' | 'UNLOCK_REQUEST' | 'SUBMISSION' | 'LESSON' | 'AI_DRAFT' | 'USER_APPROVAL';
  icon: string;
  actorName: string | null;
  messageKey: string;
  messageParams: Record<string, string | number>;
  createdAt: string;
  target: {
    type: 'GROUP' | 'USER' | 'PART' | 'LESSON' | 'PROMPT' | 'HELP_REQUEST';
    id: string;
  } | null;
  unread: boolean;
}
```

How to build the data:

- `totalStudents`: approved users with role `STUDENT`.
- `onlineNow`: active `LessonPresence` records with no `leftAt`, or current socket presence once realtime is reliable.
- `openHelpRequests`: `HelpRequest.status = OPEN`.
- `lessonsThisWeek`: `LessonSession.startedAt >= startOfWeek`.
- `pendingApprovals`: users with role `STUDENT`, `approved = false`, or status `PENDING`.
- `pendingUnlocks`: `UnlockRequest.status = PENDING`.
- `groups`: real `Group` records with member counts, latest session, open help request count, stuck presence count.
- `heatmap`: compute from `PartProgress`, `StepProgress`, and `Submission`; for v1 use themes/parts as rows, then move to micro-skills when the concept mastery model exists.
- `activity`: merge real records from help requests, unlock requests, submissions, lesson starts/ends, prompt generation logs, and user registrations.

Remove mock activity pushes from the service once equivalent seed data exists.

### 3. Fix The Data Model Gaps

Minimal Prisma additions for a useful teacher dashboard:

- Add group teaching context:

Merge these fields into the existing models; do not remove existing relations such as `members`, `sessions`, `group`, or `presences`.

```prisma
model Group {
  id            String   @id @default(uuid())
  name          String
  courseId      String?
  currentPartId String?
  isIndividual  Boolean  @default(false)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  course      Course?     @relation(fields: [courseId], references: [id])
  currentPart CoursePart? @relation("GroupCurrentPart", fields: [currentPartId], references: [id])
  members     GroupMember[]
  sessions    LessonSession[]
}

model Course {
  id          String   @id @default(uuid())
  title       String
  icon        String?
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  themes    Theme[]
  homeworks Homework[]
  groups    Group[]
}

model CoursePart {
  id         String   @id @default(uuid())
  title      String
  order      Int
  stepsCount Int      @default(0)
  themeId    String
  theme      Theme    @relation(fields: [themeId], references: [id])
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  steps            Step[]
  progress         PartProgress[]
  requests         UnlockRequest[]
  currentForGroups Group[]         @relation("GroupCurrentPart")
  lessonSessions   LessonSession[] @relation("LessonCurrentPart")
}
```

- Add lesson context:

```prisma
model LessonSession {
  id            String    @id @default(uuid())
  groupId       String?
  currentPartId String?
  startedAt     DateTime  @default(now())
  endedAt       DateTime?
  active        Boolean   @default(true)

  currentPart CoursePart? @relation("LessonCurrentPart", fields: [currentPartId], references: [id])
}
```

- Replace string statuses with enums where possible:
  - help request status
  - unlock request status
  - lesson presence state
- Later, add micro-skill mastery models:

```prisma
model Concept {
  id    String @id @default(uuid())
  key   String @unique
  title String
}

model UserConceptMastery {
  id           String   @id @default(uuid())
  userId       String
  conceptId    String
  scorePercent Int
  attempts      Int      @default(0)
  lastSeenAt    DateTime @default(now())

  @@unique([userId, conceptId])
}
```

For first implementation, do not block the dashboard on the concept models. Use part/theme progress for the heatmap, but design the response so the row source can later change from part rows to concept rows without rewriting the Vue component.

### 4. Implement Teacher Actions

User approval:

```text
GET  /api/teacher/pending-students
POST /api/teacher/students/:id/approve
POST /api/teacher/students/:id/reject
```

Implementation notes:

- Approve sets `approved = true` and `status = ACTIVE`.
- Reject sets `approved = false` and `status = INACTIVE`, or deletes the pending account if that is the chosen product rule.
- The banner count updates after approval/rejection.

Unlock requests:

```text
GET  /api/teacher/unlock-requests?status=PENDING
POST /api/teacher/unlock-requests/:id/approve
POST /api/teacher/unlock-requests/:id/reject
```

Implementation notes:

- Approve sets request status to `APPROVED`.
- Approve also upserts `PartProgress` for that user/part to `NOT_STARTED` or `IN_PROGRESS`.
- Reject sets request status to `REJECTED` and does not unlock progress.
- Every action should create an activity item or derive one from the updated record.

Groups:

```text
GET    /api/teacher/groups
POST   /api/teacher/groups
PATCH  /api/teacher/groups/:id
DELETE /api/teacher/groups/:id
POST   /api/teacher/groups/:id/members
DELETE /api/teacher/groups/:id/members/:userId
```

Implementation notes:

- The dashboard group cards only need create/edit/add/remove for v1.
- Individual lessons stay modeled as a group with one student.
- New group modal fields:
  - name
  - course
  - current part
  - students
  - `isIndividual`

Lessons:

```text
POST /api/lessons/groups/:groupId/start
POST /api/lessons/:sessionId/end
GET  /api/lessons/live/:groupId
```

Implementation notes:

- Starting a lesson should close any other active session for that group or return the existing active session.
- `TeacherDashboardView.vue` should call start lesson with the selected `group.id`.
- Route to `/teacher/lesson/:groupId`, not a hard-coded group.
- Update router from:

```text
/teacher/lesson/group-python-a
```

to:

```text
/teacher/lesson/:groupId
```

Help requests:

```text
GET  /api/help/open
POST /api/help/:helpRequestId/answer
POST /api/help/:helpRequestId/resolve
```

Implementation notes:

- Answer stores `reply`, sets status to `RESOLVED`, and emits a socket event to the student if online.
- Resolve without text should still set status to `RESOLVED`.
- Dashboard activity and notification counts update after resolve.

Courses/content:

```text
POST /api/courses
GET  /api/courses
GET  /api/courses/:courseId
```

Implementation notes:

- The existing create course action is a good start.
- Validate title uniqueness before generating an ID.
- Do not auto-publish generated content.
- Add a route for content editing before connecting the quick action:

```text
/teacher/courses
/teacher/courses/:courseId/edit
```

Reports:

```text
GET /api/teacher/groups/:groupId/report?range=week
```

Implementation notes:

- Report v1 can be read-only:
  - attendance
  - completed parts
  - stuck/help counts
  - weak concepts or weak parts
  - homework completion

### 5. Finish The Vue Dashboard

Files:

- `apps/web/src/views/TeacherDashboardView.vue`
- `apps/web/src/stores/teacher.ts`
- `apps/web/src/api.ts`
- `apps/web/src/router/index.ts`
- `apps/web/src/composables/useI18n.ts`
- reusable UI components under `apps/web/src/components`

Store:

- Replace `any` with explicit interfaces matching the API contract.
- Add state:

```ts
const dashboardData = ref<TeacherDashboardResponse | null>(null);
const isDashboardLoading = ref(false);
const dashboardError = ref<string | null>(null);
```

- Add typed actions:
  - `fetchDashboardData`
  - `fetchNotifications`
  - `markNotificationRead`
  - `approveStudent`
  - `rejectStudent`
  - `approveUnlockRequest`
  - `rejectUnlockRequest`
  - `createGroup`
  - `updateGroup`
  - `startLesson`
  - `resolveHelpRequest`
  - `createCourse`

View:

- Keep the layout from `pages/teacher-dashboard.html`.
- Replace all placeholder buttons with real actions or real routes.
- Add loading skeletons for stats, groups, heatmap, and activity.
- Add empty states:
  - no groups
  - no activity
  - no notifications
  - no pending approvals
  - no heatmap data
- Add error state with retry.
- Do not use `v-html` for activity/notification text. Render from structured `messageKey` and `messageParams`.
- Use `BaseButton`, `BaseModal`, `BaseBadge`, `BaseCard` where they match existing style.
- Keep code editors dark in light mode.
- Ensure mobile:
  - one-column dashboard layout below 1024px
  - two-column quick actions on small screens
  - no text overlap inside cards/buttons

Routes to wire:

```text
/teacher
/teacher/users
/teacher/lesson/:groupId
/teacher/watch/:id
/teacher/homework
/teacher/analytics/ai
/teacher/courses
/teacher/courses/:courseId/edit
/teacher/groups/:groupId/report
```

Fix current route/action mismatches:

- `router.push('/teacher/analytics')` should be `/teacher/analytics/ai`.
- `navigateToLiveLesson()` must accept `groupId`.
- Topbar teacher nav must work for role `TEACHER`.

### 6. Add Realtime Updates

The dashboard should refresh without manual reload for live teaching events.

Socket events:

```text
teacher:joinDashboard
dashboard:statsUpdated
dashboard:activityCreated
dashboard:notificationCreated
dashboard:groupUpdated
lesson:studentPresenceUpdated
help:created
help:resolved
unlock:created
unlock:resolved
```

Implementation notes:

- Join teacher dashboard room after authenticated teacher opens `/teacher`.
- Keep polling fallback every 30 seconds for dashboard data.
- Use sockets for counts and new activity items, not for heavy full-table reloads.
- When a socket update arrives, patch the store or refetch only the affected section.

### 7. I18n Requirements

All visible dashboard text must use keys. Add missing keys to `useI18n.ts` or split translations into `apps/web/src/i18n/uk.ts` and `apps/web/src/i18n/ru.ts` if the file becomes too large.

Needed key groups:

```text
teacher.dashboard.title
teacher.dashboard.welcome
teacher.dashboard.stats.students
teacher.dashboard.stats.onlineNow
teacher.dashboard.stats.helpRequests
teacher.dashboard.stats.lessonsThisWeek
teacher.dashboard.banner.unlocks
teacher.dashboard.banner.pendingStudents
teacher.dashboard.groups.title
teacher.dashboard.groups.new
teacher.dashboard.groups.manage
teacher.dashboard.groups.report
teacher.dashboard.groups.startLesson
teacher.dashboard.quickActions.title
teacher.dashboard.quickActions.createCourse
teacher.dashboard.quickActions.editContent
teacher.dashboard.quickActions.aiGeneration
teacher.dashboard.quickActions.reports
teacher.dashboard.heatmap.title
teacher.dashboard.activity.title
teacher.dashboard.empty.groups
teacher.dashboard.empty.activity
teacher.dashboard.error.loadFailed
teacher.notifications.title
teacher.notifications.empty
teacher.users.pendingTitle
teacher.unlockRequests.title
common.cancel
common.create
common.save
common.retry
common.dismiss
common.loading
```

Use Ukrainian as default and Russian as the switchable locale.

### 8. Security And Data Safety

- Never return password hashes from any user endpoint.
- Never expose one student's email to another student.
- Protect all teacher APIs with JWT and role checks.
- Sanitize or avoid HTML in all activity/notification responses.
- Use DTOs and validation for all mutation payloads.
- Add rate limits for AI endpoints, not necessarily for dashboard read endpoints.
- Avoid trusting frontend `userId` for student actions; use JWT user identity where possible.
- For teacher actions that target a student, validate that the target exists and is a student.
- Do not auto-publish AI content after generation; keep teacher approval in the flow.

### 9. Testing Checklist

Backend unit/e2e:

- Teacher can log in with `.env` credentials.
- Wrong password fails.
- Student cannot call teacher dashboard endpoints.
- `GET /api/teacher/dashboard` returns correct counts from seeded data.
- Approving a student changes banner count.
- Approving an unlock request changes request status and unlocks part progress.
- Starting a lesson creates or reuses an active session for the selected group.
- Resolving a help request removes it from open-help counts.

Frontend unit:

- Auth store normalizes role to `TEACHER`.
- Router allows teacher into `/teacher`.
- Router blocks student from `/teacher`.
- Teacher store maps dashboard response without `any`.
- Dashboard renders loading, empty, error, and loaded states.

E2E:

- Start API and web.
- Login as teacher.
- Open `/teacher`.
- Verify stat cards render.
- Verify at least one group card renders from API.
- Click start lesson on a group and verify route is `/teacher/lesson/<groupId>`.
- Open notification dropdown.
- Approve a pending student from `/teacher/users` and verify dashboard banner updates.
- Create a course from the modal and verify it appears in course list/API.

Commands:

```bash
npm run typecheck
npm run build
npm test -w @teach-platform/api
npm run test -w @teach-platform/web
npx playwright test
```

Add missing scripts before relying on those commands if a workspace package does not yet define them.

## Recommended First Coding Pass

Implement in this exact order:

1. Fix role normalization and route role guards in the frontend.
2. Add backend `RolesGuard` and protect current dashboard/notification/user-approval endpoints.
3. Replace hard-coded teacher navigation with typed dynamic group routing.
4. Replace `any` in `teacher.ts` with typed dashboard interfaces.
5. Remove `v-html` by returning structured activity/notification messages.
6. Add loading/error/empty states to `TeacherDashboardView.vue`.
7. Implement real start-lesson action for the selected group.
8. Add pending student approval and unlock request workflows.
9. Add create group modal and backend endpoint.
10. Add dashboard tests and one Playwright happy path.

This gives a genuinely working dashboard before expanding into deeper reporting, content editing, and concept-level mastery analytics.
