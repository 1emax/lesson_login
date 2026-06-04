# TeachPlatform UI Functionality Correctness Audit

## Date

2026-06-04

## Purpose

Continue the current-state research with a strict UI/functionality coverage pass.
This document records browser-visible behavior, interaction correctness,
coverage gaps, design mismatches, and relation-form findings as they are found.

## Method

- Use the Browser plugin path first for visible UI/runtime checks.
- Use the Build Web Apps frontend-testing-debugging guidance for coverage shape:
  page identity, nonblank render, framework overlay, console health, screenshot
  evidence, and interaction proof.
- Browser screenshot capture timed out on large pages; regular Playwright was
  used only as a screenshot fallback after Browser interaction checks had
  already produced the functional evidence.
- Persist discoveries immediately in relation format:

```text
Area -> Evidence -> Finding -> Impact -> Next
```

## Scope

| Role | Surfaces |
|---|---|
| Anonymous | Login/register, language/theme toggles, pending approval path |
| Student | Home, course view, learning screen, homework cards/submission, help/AI hint/live state across different progress states |
| Teacher | Dashboard, topbar, notifications, user/group management, course editor, live lesson, watch student, homework, AI analytics across different operational states |

## Running Relation Log

```text
UI audit scope -> user asked Browser + Build Web Apps -> use Browser plugin first and record fallback only if it fails -> artifact should be route/control coverage, not code changes
Dev servers -> npm run dev:api + npm run dev:web -> API compiled with 0 errors and web served at http://127.0.0.1:5173 -> UI audit can use live localhost runtime -> keep servers running until browser pass finishes
Browser plugin -> /login -> page eventually loaded with SkillForge content and no browser errors -> built-in browser path is usable -> continue UI audit with Browser, no fallback needed
Coverage scope -> user clarified teacher and student pages must be checked with different states -> audit must cover role/state combinations, not only happy-path routes -> add state coverage matrix before finalizing
Anonymous login -> Browser DOM at /login -> SkillForge login renders with email/password inputs, submit button, password visibility button, UA/RU buttons, and theme button -> route identity and baseline form are usable -> continue to stateful control checks
Anonymous password control -> click password visibility button -> password input changed from type=password to type=text -> control works visibly -> keep as implemented
Anonymous language control -> click RU on /login -> visible copy stayed Ukrainian and UA control remained the only effective state -> i18n toggle is not functionally correct on this screen -> inspect shared auth/i18n wiring before relying on language switch
Anonymous theme control -> click theme button on /login -> root data-theme stayed unset and no visible state proof was detected -> theme toggle is not functionally proven on this screen -> verify theme provider wiring and button type/event handling
Anonymous registration -> switch to register form and fill display name/email/password -> form accepts data and submit button exists -> baseline registration UI is present -> verify backend response and success/pending transition
Anonymous registration submit -> click register submit with unique email -> page stayed on register form with no visible pending approval/success copy and no Browser console errors -> user may not know whether registration succeeded -> check API response handling and pending approval UX
Student/Masha home -> login as `masha@skillforge.com` and land on `/student` -> greeting/stats shell renders but course section says `Не знайдено доступних курсів` and homework says no new tasks -> direct course access later proves assignment exists -> fix student progress/home feed before treating home as correct
Student/Masha home recheck -> reload `/student` after auth/store is warm -> stats, Python course card, and homework card render correctly -> the home bug is likely first-load/timing/restore race, not missing backend data -> add loading/await behavior so empty states do not flash incorrectly
Student/Masha API feed -> localhost API with Masha token returns `/students/my-progress` with Python course and `/homework/student/me` with the seeded homework -> backend feed is correct for this state -> investigate frontend first-load rendering rather than seed assignment
Student/Masha course -> open `/student/course/c_python` -> Python course renders 5 theme cards with `Пройдено` and `В процесі` statuses matching seed for Masha -> direct course view state mapping works for completed/in-progress -> keep as implemented, but connect home card feed
Student/Masha learning -> open `/student/learn/p_python_objects` -> step 1 renders explanation/code editor/terminal/help/AI hint/run/submit controls -> core learning UI loads real part and code content -> continue checking step advancement and exercise verification
Student/Masha step advancement -> step 1 has runnable code and no `Далі/Наступний/Продовжити` visible; only `Запустити` and `Відправити` -> user cannot passively advance without submitting/running where code is present -> good for active learning, but confirm clear success state after submit
Student/Masha help -> click help control -> help modal opens with textarea and `Відправити запит`; page also shows teacher-watch banner -> help request entry state exists -> verify submit persistence and whether watch banner appears only when teacher is truly observing
Student/Petro home -> login as `petro@skillforge.com` -> home shows Python course at 40% plus seeded homework -> warmed student home works for another student state -> keep feed, but preserve loading guard from Masha first-load finding
Student/Petro pending unlock relation -> seed has teacher-visible pending unlock for Python loops, but Petro course shows loops as `В процесі` and direct `/student/learn/p_python_loops` loads lesson -> unlock request state is not reflected in student progress -> align unlock request seed/service state with part progress
Student/Olya multi-course home -> login as `olya@skillforge.com` -> home shows both Python and Web course cards plus homework -> multi-course student home is supported -> continue locked Web state check
Student/Olya web course -> open `/student/course/c_web` -> only one available Web part is visible; locked DOM events part is absent, so no `Запросити доступ` control appears -> locked state is hidden rather than actionable -> course view must show locked prerequisites/parts for unlock workflow
Student/Olya hidden locked root cause -> `CoursesService.getPublishedCourseForStudent` filters parts to `stepsCount > 0`; seeded locked `p_web_dom_events` has no published steps -> protected draft filtering removes locked-card visibility -> decide whether locked shell metadata should be visible without exposing unpublished steps
Student/Olya locked direct route -> open `/student/learn/p_web_dom_events` -> API returns 403 and UI stays on broken learning shell (`Курс > Завантаження...`, `Крок 1 з 0`) instead of redirecting to course/unlock modal -> direct locked access handling is incorrect -> catch 403 and redirect with explicit locked/pending state
Student/Masha full lesson path -> complete `/student/learn/p_python_objects` through explanation, example, checkpoint, practice, skill gate -> run/submit/next controls, wrong checkpoint retry, failed practice feedback, successful practice feedback, skill-gate submit, and completion modal all render -> core active learning loop works for the seeded objects part -> keep as primary verified student workflow
Student/Masha practice failure -> submit starter `dog = {}` step -> sandbox returns Python `KeyError: 'name'`, attempt increments from 1 to 2, and submit remains available -> error feedback loop works -> improve explanation specificity later but flow is functional
Student/Masha part completion -> submit final skill gate then click `Завершити частину` -> modal `Частину завершено` with `До курсу` appears and course route later shows objects as `Пройдено` -> completion persistence works for this part -> reseed before teacher audit to restore original state
Student/Masha AI hint -> click `AI Підказка` on Python dictionary lesson -> modal opens with fallback text `Схоже, ти забув додати властивість або метод... (Fallback)` -> AI assist UI is wired, but fallback is generic/object/JS flavored rather than Python-step-specific -> improve fallback and prompt logging after AI pipeline work
Student watch banner -> during Masha-only lesson checks the banner `Інна (Вчитель) переглядає вашу сторінку` appeared without an intentional teacher watch session in the current check -> watch state may be sticky or too eager -> verify watch socket lifecycle before relying on banner as truth
Teacher dashboard -> login as `lemaxe@gmail.com` and open `/teacher` -> seeded banner, 1 unlock request for Petro, 2 pending approvals, stats, 3 groups, heatmap, and activity feed render -> dashboard operational overview is implemented -> verify actions individually
Teacher users/groups -> open `/teacher/users` -> 2 pending students, 8 active students, group memberships, and group cards render with lesson/course/edit actions -> management surface is populated from real seed data -> verify edit/approve/save interactions separately
Teacher course editor -> open `/teacher/courses` -> real Python/Web courses, themes, parts, step list, publish checkbox, constructor fields, and save buttons render -> manual CRUD/editor surface is implemented -> compare against new `pages/course-editor.html` for missing UX depth
Teacher course editor modes -> click `JSON`, then return to `Конструктор` -> mode switch works and exposes raw `contentJson`/`exerciseJson` vs guided fields -> useful fallback editor exists -> keep, but add AI generation affordances later
Teacher live lesson -> open `/teacher/lesson/g_python_a` -> timer, active/stuck/help counts, five seeded student cards, observe buttons, open help reply textarea, frequent-error panel, repair control, and summary control render -> live lesson command surface is implemented -> verify reply/resolve mutation separately
Teacher lesson summary -> click `Підсумок`/finish control -> modal shows course/group, duration, student count, pass rate, state counts, typical errors, repair students, next recommendations, end/homework actions -> end-of-lesson decision UI is present -> keep as source for homework draft context
Teacher watch student -> open `/teacher/watch/student-petro?name=Петро` -> route shows live observation header, resolve/close buttons, editor/console panels, and waiting code placeholder -> watch shell is implemented, but state depends on active student stream -> durable reconstruction still missing
Teacher homework draft -> open `/teacher/homework?groupId=g_python_a` -> lesson context, covered/not-covered concepts, pass rate, typical errors, struggling students, group tasks, individual repair tasks, deadline, and publish summary render -> homework generation/review surface exists -> verify add/publish
Teacher homework add/publish -> click `+ Додати завдання`, then `Опублікувати` -> group task count increases and success banner `Домашнє завдання опубліковано.` appears -> draft editing and publishing work in Browser -> reseed after mutation
Teacher AI analytics -> open `/teacher/analytics/ai` -> filters, charts, legends, and comparison table header render -> visual analytics route exists -> data is synthetic fallback when prompt logs are absent
Teacher AI analytics data root -> seed deletes `PromptTemplate`, `PromptVersion`, and `GenerationLog` and does not recreate them; `/prompts/analytics` only reads `promptVersion.findMany({ logs: true })` -> current charts use fallback hardcoded v1/v2/v3 values and table has no real rows -> wire AI generation logging before trusting analytics
Teacher approve pending student -> click first `Активувати` on `/teacher/users` -> pending count drops from 2 to 1, active count rises from 8 to 9, and `Студент активований успішно.` appears -> approval workflow works -> reseed after mutation
Teacher edit group -> click `Редагувати` on Web group -> inline form shows group name, course select, and 9 student checkboxes; click `Зберегти групу` -> `Групу оновлено.` appears -> group edit/save workflow works -> reseed after mutation
Teacher approve unlock -> click `Розблокувати` on dashboard -> unlock request disappears, notification count drops, and dashboard remains healthy -> teacher unlock approval action works -> reseed after mutation
Screenshot evidence -> Browser screenshot API timed out on `Page.captureScreenshot`; Playwright fallback captured `/private/tmp/teach-platform-ui-audit-*.png` -> screenshots are visual evidence only, not a substitute for Browser interaction checks -> keep Browser as primary audit source
```

## Screenshot Evidence

| Surface | Screenshot |
|---|---|
| Student home | `/private/tmp/teach-platform-ui-audit-student-home.png` |
| Student learning | `/private/tmp/teach-platform-ui-audit-student-learning.png` |
| Student locked direct-route broken shell | `/private/tmp/teach-platform-ui-audit-student-locked-broken-shell.png` |
| Teacher dashboard | `/private/tmp/teach-platform-ui-audit-teacher-dashboard.png` |
| Teacher live lesson | `/private/tmp/teach-platform-ui-audit-teacher-live-lesson.png` |
| Teacher course editor | `/private/tmp/teach-platform-ui-audit-teacher-course-editor.png` |
| Teacher homework | `/private/tmp/teach-platform-ui-audit-teacher-homework.png` |

## Coverage Matrix

| Surface | Status | Notes |
|---|---|---|
| Browser plugin availability | In progress | Built-in browser opened `/login`; first navigation was slow but final URL/title/snapshot were correct and logs were clean. |
| Dev servers | In progress | API and web are running on `127.0.0.1:3000` and `127.0.0.1:5173`. |
| Login/register | Partial | Login and register forms render; password visibility works. RU/theme toggles did not visibly change state in Browser, and registration submit did not show a visible pending/success transition. |
| Student home | Partial | Warm `/student` renders stats, Python course, and seeded homework. First landing after login briefly showed empty course/homework states, so loading/restore timing needs hardening. |
| Student course view | Risky | Python route shows completed/in-progress/not-started states, but pending unlock is not reflected for Petro and Olya's locked Web part is hidden instead of actionable. |
| Student learning screen | Partial | Full Masha objects flow works through run, checkpoint, practice, skill gate, and completion modal. Direct locked access still leaves a broken shell after 403. |
| Teacher dashboard | Complete for seeded overview/unlock | Seeded stats, unlock request, banner, groups, heatmap, activity, and unlock approval verified. |
| Teacher users/groups | Complete for approve/edit-save | Pending approvals, active students, group memberships, approve-user, group edit form, and save flow verified. |
| Teacher course editor | Partial | Manual editor loads real course/theme/part/step data and constructor/JSON modes work; it does not match the richer new design or include AI generation controls. |
| Teacher live lesson | Partial | Active lesson dashboard, help/stuck/active cards, reply box, repair control, and summary modal render. Reply/resolve mutation still targeted. |
| Teacher watch student | Partial | Watch route opens with observe/resolve controls and workspace panels, but shows a streaming placeholder without durable seeded workspace state. |
| Teacher homework | Complete for draft/publish path | Draft context, group/individual tasks, add-task, and publish success verified in Browser. |
| Teacher AI analytics | Risky | Route renders charts and filters, but current seed has no prompt versions/logs, so visible metrics are fallback/synthetic. |

## State Coverage Matrix

| Role | State | Pages/Controls To Check | Status |
|---|---|---|---|
| Anonymous | default login | Login form, password visibility, theme/lang toggles | Partial |
| Anonymous | registration submitted | Register form, pending approval redirect/screen | Partial |
| Student | approved with active progress | Home, course cards, current part, homework | Partial |
| Student | completed/in-progress/locked/pending unlock parts | Course view part rows/actions | Risky |
| Student | lesson step states | explanation, example, checkpoint, practice, skill gate, completion modal | Complete for seeded objects part |
| Student | help/AI assist | help modal/send state, AI hint fallback, live status update | Partial |
| Student | homework | visible tasks, individual filtering, submit state | In progress |
| Teacher | dashboard with seeded alerts | stats, banner, heatmap, activity, notifications | Complete for overview + unlock approval |
| Teacher | pending approvals/groups | approval actions, group edit, course assignment | Complete for approve + edit/save |
| Teacher | course editor states | empty/create/edit/save/publish/json-guided states | Partial |
| Teacher | live lesson states | active/stuck/help/idle cards, summary, repair modal, answer flow | Partial |
| Teacher | watch student | workspace stream, close/resolve controls, cursor overlay | Partial |
| Teacher | homework generation | draft, edit, duplicate/delete/add, publish state | Complete for add/publish; duplicate/delete not deeply checked |
| Teacher | AI analytics | empty/logged fallback states, filters, charts/table | Risky |

## Findings

### Anonymous/Auth

| Finding | Evidence | Impact | Recommended Next |
|---|---|---|---|
| Login/register forms render, but language switch is not visibly functional on login | Browser click on `RU` left login/register copy Ukrainian | Bilingual UI promise is not reliable for unauthenticated users | Inspect login-local i18n state and whether language buttons submit the form instead of changing locale |
| Theme toggle is not functionally proven on login | Browser click on theme control left root `data-theme` unset | Light/dark support may be broken or only partially wired on auth screens | Inspect theme provider and login button behavior |
| Registration submit lacks visible success/pending state | Browser filled unique email and clicked `Зареєструватися`; page stayed on register form with no pending approval message | New student may not know whether account creation worked | Check API response handling and add/verify explicit pending approval state |

### Student

| Finding | Evidence | Impact | Recommended Next |
|---|---|---|---|
| Student home can briefly show false empty states after login | First Masha landing showed no courses/homework; reload after auth/store warm showed Python course, stats, and seeded homework; API feed is correct | Students may see a confusing empty home during auth/data initialization | Add explicit loading state or await auth restore before rendering empty course/homework states |
| Course view status cards work for completed/in-progress | Masha Python course shows variables/functions/DOM/loops as `Пройдено` and objects as `В процесі` | Direct course page supports real progress state scanning | Keep state mapping, then verify locked and pending states with Olya/Petro |
| Pending unlock is not reflected for Petro | Seed creates `req-unlock-petro`, but Petro sees loops as `В процесі` and can open `/student/learn/p_python_loops` | Student and teacher may disagree about whether access is pending or granted | When creating/seeding unlock requests, also set `PartProgress` to `PENDING_UNLOCK`, or derive student display from active `UnlockRequest` |
| Locked Web part is hidden from Olya course view | Olya `/student/course/c_web` only shows available `Об'єкт користувача`; no locked DOM events card or request button | Student cannot discover why a later part is unavailable or request unlock from the course page | Return locked course structure to students while keeping content/steps protected |
| Published-step filtering removes locked metadata | Code filters student course parts to `stepsCount > 0`; seeded locked `p_web_dom_events` has zero published steps | Draft protection and unlock discoverability are coupled too tightly | Expose safe part metadata/status for locked parts separately from step content |
| Direct locked lesson access leaves broken shell | Olya `/student/learn/p_web_dom_events` showed 403 console error, `Курс > Завантаження...`, `Крок 1 з 0`, and run/submit buttons | Guessed/deep links create a confusing broken learning screen | Catch 403 in `LearningView`, redirect to course with locked/pending query, and show unlock modal or access message |
| Learning screen loads real code exercise shell | Masha objects lesson shows dictionary code, editor, terminal, help, AI hint, run, and submit | Core learning route is usable and active-task oriented | Verify run/submit results, checkpoint options, practice state, skill gate state, and completion modal |
| Full seeded lesson flow works | Masha completed objects lesson through explanation/example run, checkpoint wrong+correct, practice error+success, skill gate success, and completion modal | The core student learning loop is real and usable for at least one seeded multi-step part | Preserve this as the baseline for future course/AI-generated content QA |
| Practice error feedback is functional | Empty dog dictionary submission returns sandbox `KeyError`, increments attempt count, and keeps submit controls available | Students get active correction instead of silent failure | Improve error explanation specificity over time |
| AI hint UI is wired but fallback is generic | Python dictionary step opens `Підказка від ШІ` with generic object syntax fallback | Helpful as availability fallback, but may confuse Python students | Make fallback language/topic aware and log diagnosis generations |
| Help modal opens from learning screen | Clicking help opens a modal with context textarea and send/cancel controls | Student can begin a help request from the exact lesson step | Verify help submit persistence and teacher dashboard/live lesson reflection |
| Watch banner appeared during student help check | Learning screen showed `Інна (Вчитель) переглядає вашу сторінку` after opening help | Could be correct only if teacher watch is active; otherwise it may confuse students | Recheck watch-store state with teacher watch route and student socket behavior |

### Teacher

| Finding | Evidence | Impact | Recommended Next |
|---|---|---|---|
| Dashboard seeded overview renders | `/teacher` shows unlock request, pending approval banner, stats, groups, heatmap, and activity | Teacher has a functional command-center overview | Verify unlock approve/reject and notification dropdown behavior |
| Users/groups page renders real management data | `/teacher/users` shows two pending students, eight active students, three groups, memberships, and lesson/course/edit actions | Teacher can inspect current roster and group assignment state | Verify approve-user and edit-group save workflows in targeted checks |
| Approval and group edit workflows work | Browser click activated a pending student, opened group edit with course/student controls, saved with `Групу оновлено.` | Teacher can perform core roster maintenance | Keep these covered in smoke tests after future UI redesign |
| Unlock approval works from dashboard | Browser click on `Розблокувати` removed Petro unlock request and updated banner/notification count | Teacher can resolve unlock requests | Reconcile with student-side pending status bug found earlier |
| Manual course editor is functional but visually behind design | `/teacher/courses` loads real courses/themes/parts/steps and constructor/JSON modes; new `pages/course-editor.html` is much richer | Course editing can work today, but the UI does not yet support planned AI-first authoring or dense design affordances | Use the current editor as fallback and implement AI/content-generation UI based on new designs |
| Live lesson dashboard is functionally populated | `/teacher/lesson/g_python_a` shows active/stuck/help cards, open help textarea, error patterns, repair and summary controls | Teacher can triage a running lesson from seeded/live state | Verify response submission and repair modal behavior |
| Lesson summary modal works | Summary modal shows duration, pass rate, group states, typical errors, repair students, recommendations, finish and homework actions | End-of-lesson review and homework handoff are available | Keep summary data aligned with homework draft fields |
| Watch route is only live-stream ready | `/teacher/watch/student-petro` shows placeholder code until stream arrives | Teacher cannot inspect prior workspace state after reconnect/no active student stream | Implement durable workspace reconstruction or clearly communicate waiting state |
| Homework draft review/publish works | `/teacher/homework?groupId=g_python_a` shows lesson context, grouped tasks, individual repair tasks; add task increases count; publish shows success | Teacher can review and publish homework after a lesson | Add explicit generated-vs-edited trace and connect this path to `GenerationLog` |
| AI analytics renders synthetic fallback metrics | Seed deletes prompt/log tables and does not recreate entries; charts show fallback v1/v2/v3 values while table has only headers | Teacher may mistake placeholder analytics for real prompt performance | Seed representative prompt/log data or show an explicit empty state until `GenerationLog` is wired |

## Current UI Work Order

1. Fix student locked/pending access states:
   show safe locked-part metadata on course pages, reflect pending unlock state,
   and redirect locked direct lesson routes instead of leaving broken shells.
2. Harden auth/data loading on student home so false empty states cannot flash
   after login.
3. Fix language/theme toggles on auth/app layout and ensure button types do not
   accidentally submit forms.
4. Implement AI-assisted course/content generation UI using
   `pages/ai-generator-v2-split.html`, while keeping the manual course editor
   as fallback and aligning it toward `pages/course-editor.html`.
5. Wire `PromptTemplate`/`PromptVersion`/`GenerationLog` before trusting AI
   analytics or generated-content traceability.
6. Improve watch-student from live-only placeholder streaming to durable
   workspace reconstruction or a very explicit waiting/offline state.
7. Add targeted regression tests for the browser-found issues: locked direct
   route, pending unlock display, student home loading, auth toggles, and AI
   analytics empty state.
