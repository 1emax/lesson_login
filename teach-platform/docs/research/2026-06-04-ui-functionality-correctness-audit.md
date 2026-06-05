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
Anonymous language control -> click RU on /login -> visible copy stayed Ukrainian and UA control remained the only effective state -> i18n toggle is not functionally correct on this screen -> RESOLVED 2026-06-05 in `apps/web/src/views/LoginView.vue` by wiring auth footer language buttons to `useAppStore().setLocale`, translating login/register/success copy, and updating `html lang`
Anonymous theme control -> click theme button on /login -> root data-theme stayed unset and no visible state proof was detected -> theme toggle is not functionally proven on this screen -> RESOLVED 2026-06-05 in `apps/web/src/views/LoginView.vue` and `apps/web/src/composables/useTheme.ts`; auth theme button now toggles real `data-theme`, persists both theme keys, and updates the visible icon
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
Screenshot evidence -> Browser screenshot API timed out on `Page.captureScreenshot`; Playwright fallback captured `test-results/browser-screenshots/teach-platform-ui-audit-*.png` -> screenshots are visual evidence only, not a substitute for Browser interaction checks -> keep Browser as primary audit source
Research docs commit -> staged exactly the current-state audit, UI audit, and AI pipeline plan -> committed as `e834eda Add UI audit research docs` while leaving `../script.js` unstaged -> second audit additions now stay separate from the first research snapshot
Second audit setup -> API/web restarted and database reseeded -> API compiled with 0 errors, Vite served `127.0.0.1:5173`, seed restored high-fidelity demo data -> stateful UI checks start from known baseline
Student/Masha homework active state -> Browser login to `/student` -> one homework card renders with `Потрібно здати` and 5 modal answer boxes -> active homework visibility and modal task entry work for the seeded student
Student/Masha homework submission -> fill all 5 answer boxes and submit -> UI shows `Домашнє завдання відправлено.`, `Вже відправлено:`, and `Нових домашніх завдань немає.` -> homework submit and completed-state rendering work for a full-answer happy path
Student/Masha homework repair visibility -> same modal after seeded homework publish -> no obvious separate individual-repair framing was visible in the modal text -> privacy may be okay, but individual repair tasks are not visually distinguished as the positive confidence practice promised by product rules
Teacher homework draft repair state -> Browser opened `/teacher/homework?groupId=g_python_a` after reseed -> draft shows `3 групових завдань + 3 індивідуальних` with student names in the individual repair section -> teacher can review generated group and individual repair work before publish
Teacher homework edit/duplicate/delete -> edit first group-task title, click duplicate, then delete the duplicate -> publish summary changes from `3+3` to `4+3` and back to `3+3` -> inline editing and duplicate/delete controls work for group tasks
Teacher homework publish after edits -> click publish on edited draft -> success banner `Домашнє завдання опубліковано.` appears -> teacher publish path works after local draft mutations, not only untouched generated drafts
Student/Masha individual repair visibility -> after teacher publishes draft with individual tasks for Petro, Oleg, and Masha -> Masha sees one new homework whose modal has 4 answer boxes: 3 group tasks plus her own repair task -> student-specific homework filtering works for assigned repair
Student/Masha individual repair privacy -> inspect the same student modal -> no `Індивідуальне: Петро` or `Індивідуальне: Олег` text appears -> other students' individual repair tasks do not leak through the UI/API-filtered tasks list
Student/Masha individual repair framing -> same modal exposes `repair`/individual task metadata but no visible positive framing like `Додаткова практика для впевненості` -> the product promise of non-punitive repair framing is not yet expressed on the student homework modal
Student/Masha help submit -> from `/student/learn/p_python_objects`, open help modal, enter a unique message, and click send -> UI shows `Запит допомоги надіслано вчителю` -> student help request submission and success feedback work from the learning context
Student/Masha watch banner during help -> same post-submit learning screen still shows `Інна (Вчитель) переглядає вашу сторінку` during a student-only check -> the watch banner may be sticky/eager and needs socket lifecycle verification
Teacher live help reflection -> after Masha submits a unique help message, open `/teacher/lesson/g_python_a` -> the help panel shows the exact message and Masha is marked in the help state -> student help requests persist and surface in the teacher live lesson UI
Teacher live help reply -> fill the scoped teacher reply textarea and send -> the matching help request count becomes 0 and the help panel no longer shows that message -> teacher reply resolves/removes the help request from the live lesson surface
Teacher notifications dropdown -> open bell on `/teacher` -> dropdown shows 6 notification items with unread count and seeded stuck/help/unlock alerts -> teacher notification list is populated and visible from the app chrome
Teacher notification action -> click the first stuck-student notification -> route changes to `/teacher/lesson/g_python_a` and dropdown closes -> notification routing works for live-lesson alerts
Teacher live repair modal -> click `⚡ Ремонтний раунд` on live lesson -> modal opens with skill select, explanation card, and launch/cancel controls -> repair command UI is present and understandable before launch
Teacher live repair modal select bug -> inspect repair modal options -> `Виберіть навичку...` appears twice because the select has duplicate empty options -> minor UI polish bug before repair workflow implementation
Teacher lesson summary/end -> open `📊 Підсумок`, then click `Завершити урок` -> summary status changes to `Завершено` -> lesson end action works from the summary modal
Teacher summary to homework -> click `📝 Домашнє завдання` from summary -> route changes to `/teacher/homework?groupId=g_python_a` and homework draft page renders -> end-of-lesson homework handoff is wired
Auth registration pending state -> register a unique new student through `/login` -> app routes to `/pending` and displays the registered email -> fresh registration now has visible pending-approval feedback
Auth pending login state -> return to login and sign in as the unapproved registered student -> app routes back to `/pending` with the same email -> unapproved account login is correctly blocked from student routes and shown a clear pending screen
Auth login/register switches fixed -> Browser on `http://127.0.0.1:5173/login` after 2026-06-05 patch -> RU changes visible login/register copy and `html lang`, theme changes `data-theme` and icon, login bottom matches `pages/login.html`, and register footer language toggle is compact/centered (`99px` toggle inside `346px` form) -> auth toggle/design mismatch is solved for the checked desktop state; `npm run typecheck --workspace apps/web` passed
Responsive/student locked route -> narrow viewport check on Olya direct `/student/learn/p_web_dom_events` -> screenshot shows tall mostly blank learning shell with `Loading...`, terminal, and no locked/access explanation -> locked direct-route bug is severe on mobile too
Responsive/teacher live lesson -> narrow viewport check on `/teacher/lesson/g_python_a` -> no horizontal overflow, repair button and student cards remain usable, but text is compressed into two narrow card columns and `Підсумок` is not visible in the first viewport -> mobile scanability is partial rather than polished
Focused smoke cross-check -> ran `npx playwright test e2e/homework.smoke.spec.ts e2e/live-help.smoke.spec.ts` -> 2 passed in 3.1m and smoke teardown reseeded the database -> homework/privacy and live-help browser findings have automated confirmation
```

## Screenshot Evidence

| Surface | Screenshot |
|---|---|
| Student home | `test-results/browser-screenshots/teach-platform-ui-audit-student-home.png` |
| Student learning | `test-results/browser-screenshots/teach-platform-ui-audit-student-learning.png` |
| Student locked direct-route broken shell | `test-results/browser-screenshots/teach-platform-ui-audit-student-locked-broken-shell.png` |
| Teacher dashboard | `test-results/browser-screenshots/teach-platform-ui-audit-teacher-dashboard.png` |
| Teacher live lesson | `test-results/browser-screenshots/teach-platform-ui-audit-teacher-live-lesson.png` |
| Teacher course editor | `test-results/browser-screenshots/teach-platform-ui-audit-teacher-course-editor.png` |
| Teacher homework | `test-results/browser-screenshots/teach-platform-ui-audit-teacher-homework.png` |
| Student homework active card | `test-results/browser-screenshots/teach-platform-ui-audit2-student-homework-card.png` |
| Student homework modal | `test-results/browser-screenshots/teach-platform-ui-audit2-student-homework-modal.png` |
| Student homework submitted state | `test-results/browser-screenshots/teach-platform-ui-audit2-student-homework-submitted.png` |
| Teacher homework individual draft | `test-results/browser-screenshots/teach-platform-ui-audit2-teacher-homework-draft-individual.png` |
| Student individual repair modal | `test-results/browser-screenshots/teach-platform-ui-audit2-student-individual-repair-modal.png` |
| Student help submitted | `test-results/browser-screenshots/teach-platform-ui-audit2-student-help-sent.png` |
| Teacher live help request | `test-results/browser-screenshots/teach-platform-ui-audit2-teacher-live-help-request.png` |
| Teacher notification dropdown | `test-results/browser-screenshots/teach-platform-ui-audit2-teacher-notifications-open.png` |
| Teacher repair modal | `test-results/browser-screenshots/teach-platform-ui-audit2-teacher-repair-modal.png` |
| Teacher summary after lesson end | `test-results/browser-screenshots/teach-platform-ui-audit2-teacher-summary-after-end.png` |
| Auth pending after registration | `test-results/browser-screenshots/teach-platform-ui-audit2-auth-pending-after-register.png` |
| Mobile student locked shell | `test-results/browser-screenshots/teach-platform-ui-audit2-mobile-student-locked-shell.png` |
| Mobile teacher live lesson | `test-results/browser-screenshots/teach-platform-ui-audit2-mobile-teacher-live-lesson.png` |

## Coverage Matrix

| Surface | Status | Notes |
|---|---|---|
| Browser plugin availability | Complete for audit | Built-in Browser was used for the second pass, including DOM snapshots, interactions, and screenshots. |
| Dev servers | Complete for audit | API and web ran on `127.0.0.1:3000` and `127.0.0.1:5173`; database was reseeded before the second pass. |
| Login/register | Complete for checked auth controls | Login/register, password visibility, pending approval, RU/UA switch, theme switch, and the bottom controls matching `pages/login.html` were verified after the 2026-06-05 fix. |
| Student home | Partial | Warm `/student` renders stats, Python course, and seeded homework. First landing after login briefly showed empty course/homework states, so loading/restore timing needs hardening. |
| Student course view | Risky | Python route shows completed/in-progress/not-started states, but pending unlock is not reflected for Petro and Olya's locked Web part is hidden instead of actionable. |
| Student learning screen | Partial | Full Masha objects flow works through run, checkpoint, practice, skill gate, help submit, and completion modal. Direct locked access still leaves a broken shell after 403. |
| Student homework | Complete with framing gap | Active, submitted, empty-after-submit, and individual-repair filtering states verified. Positive repair framing is still missing. |
| Teacher dashboard | Complete for seeded overview/unlock/notifications | Seeded stats, unlock request, banner, groups, heatmap, activity, unlock approval, and notification dropdown navigation verified. |
| Teacher users/groups | Complete for approve/edit-save | Pending approvals, active students, group memberships, approve-user, group edit form, and save flow verified. |
| Teacher course editor | Partial | Manual editor loads real course/theme/part/step data and constructor/JSON modes work; it does not match the richer new design or include AI generation controls. |
| Teacher live lesson | Complete for core desktop states; partial mobile polish | Active lesson dashboard, help reply/resolve, repair modal, summary/end, and homework transition verified. Narrow viewport has no horizontal overflow but is compressed. |
| Teacher watch student | Partial | Watch route opens with observe/resolve controls and workspace panels, but shows a streaming placeholder without durable seeded workspace state. |
| Teacher homework | Complete for draft/edit/publish path | Draft context, group/individual tasks, add-task, inline edit, duplicate/delete, publish success, and summary transition verified in Browser. |
| Teacher AI analytics | Risky | Route renders charts and filters, but current seed has no prompt versions/logs, so visible metrics are fallback/synthetic. |

## State Coverage Matrix

| Role | State | Pages/Controls To Check | Status |
|---|---|---|---|
| Anonymous | default login | Login form, password visibility, theme/lang toggles | Complete for checked auth controls |
| Anonymous | registration submitted | Register form, pending approval redirect/screen | Complete |
| Student | approved with active progress | Home, course cards, current part, homework | Partial |
| Student | completed/in-progress/locked/pending unlock parts | Course view part rows/actions | Risky |
| Student | lesson step states | explanation, example, checkpoint, practice, skill gate, completion modal | Complete for seeded objects part |
| Student | help/AI assist | help modal/send state, AI hint fallback, live status update | Complete for help; partial for AI/watch |
| Student | homework | visible tasks, individual filtering, submit state | Complete with framing gap |
| Teacher | dashboard with seeded alerts | stats, banner, heatmap, activity, notifications | Complete for overview + unlock approval + notifications |
| Teacher | pending approvals/groups | approval actions, group edit, course assignment | Complete for approve + edit/save |
| Teacher | course editor states | empty/create/edit/save/publish/json-guided states | Partial |
| Teacher | live lesson states | active/stuck/help/idle cards, summary, repair modal, answer flow | Complete for core desktop |
| Teacher | watch student | workspace stream, close/resolve controls, cursor overlay | Partial |
| Teacher | homework generation | draft, edit, duplicate/delete/add, publish state | Complete for checked controls |
| Teacher | AI analytics | empty/logged fallback states, filters, charts/table | Risky |

## Findings

### Anonymous/Auth

| Finding | Evidence | Impact | Recommended Next |
|---|---|---|---|
| RESOLVED 2026-06-05: login/register language switch is functional | Browser on `/login` showed RU changing visible login/register copy and `html lang`; UA returns Ukrainian; buttons are `type="button"` | Bilingual unauthenticated auth UI works for the checked login/register states | Keep auth switch coverage in a future smoke/regression test |
| RESOLVED 2026-06-05: theme toggle is functional on login | Browser on `/login` showed theme click changing `data-theme` and the moon/sun icon; shared theme persistence now writes both `theme` and `skillforge-theme` keys | Light/dark auth switching works for the checked login state | Keep theme-key behavior unified when touching old `appStore.toggleTheme` users |
| RESOLVED 2026-06-05: register footer bottom mismatch with `pages/login.html` | Browser measured register footer toggle as compact/centered (`99px` inside `346px` form), matching the design intent instead of stretching full width | Register bottom controls no longer look broken compared with the HTML design | Preserve `.login-footer > .lang-toggle { display: inline-flex; }` when refactoring auth styles |
| Registration/pending path works in second pass | Browser registered a unique student, reached `/pending` with email visible, then logging in as that unapproved student returned to `/pending` | New students now have a clear pending-approval path in the verified environment | Keep this covered in auth smoke; solve problem that nothing visible changed for student at `/pending` after teaching approving |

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
| Help request submit and teacher reflection work | Unique Masha help request showed student success feedback, appeared in teacher live lesson, and disappeared after teacher reply | Cross-role help loop is functional | Preserve in smoke coverage and check student-side receipt of teacher reply separately |
| Student homework submit and completed state work | Masha filled 5 answers, submitted, then saw sent message, completed list, and no active homework | Student homework happy path is usable | Add validation/empty-answer UX later if desired |
| Individual repair task privacy works | Published teacher draft included Petro/Oleg/Masha individual tasks; Masha saw only her own repair plus group tasks | Private repair homework does not leak between students in this checked path | Keep student-specific task filtering tests |
| Individual repair lacks positive framing | Masha modal exposed repair metadata but no `Додаткова практика для впевненості`-style framing | Repair can still feel punitive or technical | Add student-facing positive copy and distinguish group vs individual tasks |
| Watch banner appeared during student help check | Learning screen showed `Інна (Вчитель) переглядає вашу сторінку` after opening help | Could be correct only if teacher watch is active; otherwise it may confuse students | Recheck watch-store state with teacher watch route and student socket behavior |
| Mobile locked route is visually severe | Narrow viewport screenshot shows mostly blank shell with `Loading...`, terminal, and no access message | Locked/deep-link failure is even more confusing on small screens | Prioritize 403 handling before mobile polish |

### Teacher

| Finding | Evidence | Impact | Recommended Next |
|---|---|---|---|
| Dashboard seeded overview renders | `/teacher` shows unlock request, pending approval banner, stats, groups, heatmap, and activity | Teacher has a functional command-center overview | Verify unlock approve/reject and notification dropdown behavior |
| Users/groups page renders real management data | `/teacher/users` shows two pending students, eight active students, three groups, memberships, and lesson/course/edit actions | Teacher can inspect current roster and group assignment state | Verify approve-user and edit-group save workflows in targeted checks |
| Approval and group edit workflows work | Browser click activated a pending student, opened group edit with course/student controls, saved with `Групу оновлено.` | Teacher can perform core roster maintenance | Keep these covered in smoke tests after future UI redesign |
| Unlock approval works from dashboard | Browser click on `Розблокувати` removed Petro unlock request and updated banner/notification count | Teacher can resolve unlock requests | Reconcile with student-side pending status bug found earlier |
| Manual course editor is functional but visually behind design | `/teacher/courses` loads real courses/themes/parts/steps and constructor/JSON modes; new `pages/course-editor.html` is much richer | Course editing can work today, but the UI does not yet support planned AI-first authoring or dense design affordances | Use the current editor as fallback and implement AI/content-generation UI based on new designs |
| Live lesson dashboard core flow works | `/teacher/lesson/g_python_a` shows states, receives help requests, resolves replies, opens repair modal, ends lesson, and routes to homework | Teacher can triage and close a running lesson from the main page | Fix small repair select duplication and keep the flow in smoke tests |
| Lesson summary modal works through end/handoff | Summary modal shows duration, pass rate, repair students, recommendations; `Завершити урок` changes status to `Завершено`; homework button routes to draft | End-of-lesson review and homework handoff are available | Keep summary data aligned with homework draft fields |
| Watch route is only live-stream ready | `/teacher/watch/student-petro` shows placeholder code until stream arrives | Teacher cannot inspect prior workspace state after reconnect/no active student stream | Implement durable workspace reconstruction or clearly communicate waiting state |
| Homework draft review/edit/publish works | `/teacher/homework?groupId=g_python_a` shows lesson context, group/individual tasks; inline edit, duplicate/delete, and publish all update visible state | Teacher can review and publish homework after a lesson | Add explicit generated-vs-edited trace and connect this path to `GenerationLog` |
| Teacher notification dropdown routes correctly | Bell opens 6 notifications; clicking a stuck-student notification routes to live lesson and closes dropdown | Teacher can jump from alert to action surface | Review notification HTML rendering for XSS risk before user-generated messages expand |
| Mobile live lesson is usable but compressed | Narrow viewport has no horizontal overflow and keeps repair visible, but two-column cards are cramped and summary is below first viewport | Teacher can use it in a pinch, but it is not polished for mobile operations | Consider single-column mobile live lesson layout after correctness fixes |
| AI analytics renders synthetic fallback metrics | Seed deletes prompt/log tables and does not recreate entries; charts show fallback v1/v2/v3 values while table has only headers | Teacher may mistake placeholder analytics for real prompt performance | Seed representative prompt/log data or show an explicit empty state until `GenerationLog` is wired |

## Current UI Work Order

1. Fix student locked/pending access states:
   show safe locked-part metadata on course pages, reflect pending unlock state,
   and redirect locked direct lesson routes instead of leaving broken shells.
2. Harden auth/data loading on student home so false empty states cannot flash
   after login.
3. Implement AI-assisted course/content generation UI using
   `pages/ai-generator-v2-split.html`, while keeping the manual course editor
   as fallback and aligning it toward `pages/course-editor.html`.
4. Wire `PromptTemplate`/`PromptVersion`/`GenerationLog` before trusting AI
   analytics or generated-content traceability.
5. Improve watch-student from live-only placeholder streaming to durable
   workspace reconstruction or a very explicit waiting/offline state.
6. Add targeted regression tests for the browser-found issues: locked direct
   route, pending unlock display, student home loading, auth toggles, and AI
   analytics empty state.

Solved 2026-06-05:

- Auth language/theme toggles and the login/register bottom-control design
  mismatch were fixed in `LoginView.vue`, `AuthLayout.vue`, `useTheme.ts`, and
  `stores/app.ts`; Browser verification on `/login` and
  `npm run typecheck --workspace apps/web` passed. Keep an auth toggle
  regression test on the backlog even though the visible issue is solved.
