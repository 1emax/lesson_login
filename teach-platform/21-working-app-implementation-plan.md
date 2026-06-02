# Working App Implementation Plan

## Summary

Build the app as a real teacher/student platform, not a static prototype. `pages/` stays the visual source of truth: implemented screens should match it pixel-perfect unless you approve a design change. Root docs define behavior, but weak/AI-written ideas should be treated critically.

Recommended first target: **seed + teach today**. The app should start with teacher login, seeded JS/Python courses, two groups, demo students, real progress/help/homework data, and a live lesson loop that can be tried immediately. AI generation should be real when configured, but never block lessons: fallback seeded/editable drafts must exist.

## Critical Product Decisions

- Keep the existing `pages/` look, including dark glass UI, emoji-style icons, cards, topbars, split learning screen, and page spacing.
- Add only missing working pages needed by docs: group management, course builder, AI generation/editor, lesson summary, diagnostic, competition, settings. These should reuse the same visual system as `pages/styles.css`.
- Do not prioritize `watch-student` or AI analytics before the teaching loop. They are useful, but lower priority.
- Questionable design/doc idea: “AI analytics from day one” is good for logging, but polished charts should not block first lessons. Store data now, build rich analytics later.
- Risky idea: complex competitions should wait. A simple group challenge mode is enough after normal lessons work.

## Implementation Order

### 1. Stabilize App Foundation

- Confirm current project structure and remove prototype-only/static data paths from runtime screens.
- Add real auth flow:
  - teacher credentials from API env;
  - student registration without email verification;
  - teacher approval before student access.
- Add role-based routing:
  - teacher screens unavailable to students;
  - student screens unavailable to unapproved users;
  - unapproved users see waiting-for-approval state, not course pages.
- Add Ukrainian default and Russian switchable UI through real i18n keys, not hardcoded text inside components.
- Add theme persistence: dark/light per user, with code editors staying dark.

### 2. Database And Seed Data

- Create real relational schema for:
  - users;
  - groups/enrollments;
  - courses/themes/parts/steps;
  - exercises/hints/solutions/checking rules;
  - progress/submissions;
  - help requests;
  - unlock requests;
  - lesson sessions/presence;
  - homework/tasks/submissions;
  - prompt templates/prompt versions/generation logs;
  - activity events.
- Seed dev database with:
  - teacher account from env;
  - two courses: JavaScript/Web and Python;
  - two groups matching today’s need;
  - demo students matching design pages: Masha, Petro, Olya, Dima, Oleg, etc.;
  - current progress/errors so student home, course view, teacher dashboard, live lesson, homework, and heatmap show real data.
- Include seeded lesson content that matches `pages/learning-screen.html`:
  - object creation;
  - checkpoints;
  - skill gate;
  - dog object practice;
  - hints;
  - common errors;
  - expected solution.
- Include known dev student passwords in local dev documentation, not exposed in UI.

### 3. Student Learning Loop

- Implement student home from real API data:
  - assigned courses;
  - progress;
  - current theme/part;
  - homework badges;
  - diagnostics.
- Implement course view with real lock states:
  - completed;
  - current;
  - locked;
  - pending unlock.
- Implement unlock request flow:
  - student submits request;
  - teacher receives notification;
  - teacher approves/rejects;
  - student view updates.
- Implement learning screen:
  - render all step types: explanation, example, practice, checkpoint, skill-gate, repair;
  - save current step, code draft, answers, hints used, attempts, output, and completion state;
  - run/check JS exercises safely;
  - run/check Python exercises through backend sandbox boundary with time/memory/no-network restrictions;
  - convert native errors into friendly explanations, using AI when available and fallback rule explanations when not.
- Enforce “no passive clicking”: important steps require prediction, checkpoint, code run, or submission before next.

### 4. Teacher Course And Group Tools

- Implement teacher dashboard from real database:
  - stats;
  - groups;
  - pending students;
  - help requests;
  - unlock requests;
  - recent activity;
  - skill heatmap.
- Implement group management:
  - approve/reject new students;
  - assign students to group;
  - assign group to course;
  - view progress and concept mastery.
- Implement course builder:
  - create/edit courses, themes, parts, steps;
  - draft/published state;
  - concept metadata: new concepts, required concepts, review concepts, excluded concepts;
  - concept load warning;
  - step editor for text, code snippets, exercises, hints, solutions, and checking rules.
- Students only see published content.

### 5. Live Lesson Runtime

- Teacher starts lesson for a group.
- Students joining the app attach to the live session.
- Live lesson dashboard updates from stored events and websocket state:
  - current step/part;
  - attempts;
  - time on step;
  - idle/stuck/help/done states;
  - latest error;
  - code preview;
  - common error patterns.
- Teacher can answer help requests; student receives answer in learning screen.
- Teacher can start repair round for selected concept; students get short targeted drills and then return to current part.
- Lesson end creates summary data for homework generation.

### 6. Homework

- After lesson, generate group homework draft from:
  - lesson summary;
  - covered concepts;
  - hard steps;
  - common errors;
  - pass rates.
- Generate individual repair homework for flagged students.
- Teacher can edit, delete, add, regenerate one task, regenerate all, save draft, and publish.
- Student home shows homework with deadline and progress.
- Student completes homework tasks with same checking system as lessons.
- Homework results feed back into skill heatmap and next lesson diagnostic.

### 7. AI System

- Add prompt templates P-01 to P-16 from docs.
- Every AI call stores:
  - prompt version;
  - input;
  - output;
  - model;
  - config;
  - timing;
  - token/cost fields if available;
  - teacher edited/approved flags.
- AI can generate:
  - theme plans;
  - part packs;
  - exercises;
  - skill gates;
  - repair drills;
  - homework;
  - friendly error explanations;
  - hints;
  - teacher quick replies;
  - lesson summaries.
- AI output must be structured and validated before saving.
- AI never publishes directly to students.
- If Gemini fails or env is missing, return a clear teacher-visible fallback draft so the lesson workflow continues.

### 8. Lower-Priority Working Features

- Watch student:
  - implement after live lesson basics;
  - reconstruct the student learning screen from state, not screen share;
  - add teacher cursor and watching indicator.
- AI analytics:
  - first show real tables from generation logs;
  - later add charts matching `pages/ai-analytics.html`.
- Diagnostics:
  - start with 5-10 task diagnostic for JS/Python foundations;
  - use results to unlock repair parts and seed skill heatmap.
- Competitions:
  - add only simple group timed challenge after normal lesson flow is stable.

## Public Interfaces And Data Contracts

- Auth:
  - `POST /auth/login`
  - `POST /auth/register`
  - `GET /auth/me`
  - `POST /auth/logout`
- Teacher:
  - groups list;
  - group detail;
  - approve student;
  - assign course;
  - dashboard summary;
  - notifications.
- Courses:
  - course list/detail;
  - theme/part/step CRUD for teacher;
  - published course read for student.
- Learning:
  - current progress;
  - save step state;
  - submit checkpoint;
  - submit exercise;
  - reveal hint;
  - view solution;
  - complete step/part.
- Sandbox/checking:
  - submit code with language, exercise id, source, and variant id;
  - return output, pass/fail, native error, friendly explanation, failed rule ids.
- Live lesson:
  - start/end lesson;
  - join session;
  - presence;
  - state update;
  - help request;
  - teacher reply;
  - repair round;
  - lesson summary.
- Homework:
  - generate draft;
  - edit draft;
  - publish;
  - student submit task;
  - teacher results.
- AI:
  - prompt templates;
  - prompt versions;
  - generation logs;
  - generation request;
  - approve/edit generated content.

## Seed Data Requirements

- Seed data must make every implemented design page look populated immediately.
- Include both “good” and “problem” students:
  - active;
  - stuck;
  - idle;
  - help requested;
  - done but shallow;
  - fragile success.
- Include JS course data for object learning and Python course data for foundations.
- Include realistic progress, errors, attempts, help requests, unlock request, homework draft, and prompt generation logs.
- Include known dev student passwords for testing, clearly documented in a local dev note, not exposed in UI.

## Test Plan

- Auth tests:
  - teacher login from env works;
  - wrong password fails;
  - unapproved student cannot access courses;
  - student cannot access teacher routes.
- Progress tests:
  - completing step saves;
  - completing part unlocks next part;
  - locked part cannot be opened without approval.
- Exercise tests:
  - wrong JS/Python code fails;
  - correct answer passes;
  - syntax error returns native and friendly messages;
  - hints increase attempt metadata.
- Live lesson tests:
  - starting lesson creates session;
  - student activity updates dashboard;
  - help request appears for teacher;
  - teacher answer appears for student.
- Homework tests:
  - generated draft can be edited and published;
  - student submission updates completion;
  - weak concepts update heatmap.
- AI tests:
  - generation logs exact prompt version and input/output;
  - missing Gemini config uses fallback draft;
  - invalid AI output is rejected, not published.
- UI tests:
  - compare key pages against `pages/` screenshots at desktop and mobile widths;
  - verify text does not overflow buttons/cards;
  - verify dark/light theme works.

## Implementation Status From Current Pass

Completed:

- Removed prototype role-only login.
- Registration now creates pending student accounts without auto-login.
- Student login is blocked until teacher approval.
- Sandbox now uses explicit language and process arguments instead of shell command interpolation.
- Course submissions now use server-side checking.
- `/courses/parts/:partId` route is ordered before `/courses/:courseId`.
- Seed data now assigns groups to courses and includes Web course content.
- Unlock requests now create real `UnlockRequest` records.
- Lesson sessions now support start/end/presence mutation endpoints.
- Homework now supports student list and submission endpoints.
- AI diagnosis endpoint returns a stable `{ feedback }` shape.
- API and web typechecks pass.
- Full workspace build passes.

Still not complete:

- Full role-based route protection is not complete.
- Course builder and AI content editor are not implemented as real working pages.
- Student homework completion UI is not implemented.
- Watch-student and AI analytics remain lower-priority partial/prototype pages.
- Visual pixel-perfect parity with all `pages/` prototypes still needs browser screenshot review and CSS refinements.

## Assumptions

- `pages/` is the pixel source of truth.
- Teacher credentials stay in `apps/api/.env`.
- Dev environment should use a seeded database, not mock frontend state.
- First real trial prioritizes seeded courses/groups and teaching flow over polished analytics.
- AI is real when configured, but fallback drafts are required so today’s lessons are not blocked by model/API problems.
