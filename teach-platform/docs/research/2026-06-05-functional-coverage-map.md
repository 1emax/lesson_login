# TeachPlatform Functional Coverage Map

## Date

2026-06-05

## Purpose

This is the app-wide coverage tree requested after the first UI audits. It is
not a claim that every button is covered. It is the checklist for proving that
claim later.

The structure is intentionally deep:

```text
Main app case/page -> subcase -> controls/states -> evidence/status -> next check
```

## Status Legend

| Status | Meaning |
|---|---|
| Checked | Verified in Browser and/or focused smoke/current code evidence. |
| Partial | Some states or controls verified, but important branches remain. |
| Unchecked | Exists in code/design but has not been directly verified yet. |
| Missing | Required by `idea.txt`, `AGENTS.md`, or design source, but no real app surface exists yet. |
| Risky | Verified enough to know there is a correctness/design problem. |

## Source Cross-Check

| Source | Product Requirement | Current Coverage Meaning |
|---|---|---|
| `idea.txt` | Teacher can manage Python/Web students, approve registration, assign languages, see progress/problems, help students, and store progress. | Covered by auth, teacher dashboard/users, course/progress, help/live lesson, but assignment/locking states need hardening. |
| `idea.txt` | AI creates theme structure, teacher corrects/regenerates, AI splits into parts, teacher edits/approves. | Partial foundation. `/teacher/ai-generator` and scoped course generator routes exist with stored variants/regeneration, but real P-01/P-02 content generation and teacher accept/save drafts are still missing. |
| `idea.txt` | Student resumes where they stopped, old parts are accessible, next part unlocks after finishing. | Partial. Resume/progress exists; locked/pending visibility and direct locked route are risky. |
| `idea.txt` | Practice should verify code and show compiler/test problems. | Partial. Sandbox and step checks work for seeded paths; broader exercise types need coverage. |
| `idea.txt` | UI language Ukrainian/Russian switchable, default Ukrainian. | Partial. App chrome has locale controls; auth screen RU/theme controls are not proven functional. |
| `AGENTS.md` | Teacher-approved publishing before student-visible content. | Partial. Manual publish exists; AI-generated approval path missing. |
| `AGENTS.md` | Skill gate failure should branch to repair practice then return. | Partial/missing. Skill gate renders as an exercise step; repair branching orchestration is not implemented. |
| `AGENTS.md` | Every AI call logs prompt version/model/input/output. | Partial/risky. Generation-set variants write `GenerationLog`, but homework/diagnose and future P-01..P-05 calls still need universal logging. |
| `pages/*.html` | Visual source of truth for existing/new screens. | Partial. Core app uses the visual system; AI generator has a basic split-shell foundation, while course editor and full generator review UI are still behind the design files. |
| `functionality-graph.md` | Broad implemented/partial/missing map. | Useful for scope, but stale in several rows. Code/browser evidence wins when graph disagrees. |
| `e2e/*.smoke.spec.ts` | Automated smoke coverage. | Covers selected flows only; does not prove every button/control. |

## Test Coverage Crosswalk

| Spec | What It Proves | What It Does Not Prove |
|---|---|---|
| `e2e/api-role-boundaries.smoke.spec.ts` | Selected student/teacher API boundaries and hidden draft-content protections. | Full route/control coverage, all lock/pending UI states, all endpoints. |
| `e2e/homework.smoke.spec.ts` | Teacher publish + student visible-task privacy + submit happy path. | Teacher draft edit details, deadline changes, empty/partial answer UX. |
| `e2e/learning-progress.smoke.spec.ts` | Student progress identity and core completion path. | All step types, locked direct route UX, server-owned completion hardening. |
| `e2e/live-help.smoke.spec.ts` | Student help appears in teacher live lesson and teacher resolves it. | Student receives teacher reply, multiple help requests, watch banner lifecycle. |
| `e2e/teacher-courses.smoke.spec.ts` | Guided course editor persistence for selected fields. | Full design parity, every step type, JSON invalid states, AI controls. |
| `e2e/teacher-users.smoke.spec.ts` | Approval/group assignment basics. | Dashboard create group modal, all group actions, edge validation. |
| `e2e/skillforge.spec.ts` | Older broad route smoke. | Current deep state/control correctness. |

## Design Delta Inventory

| Design Source | Design Controls/States | Current App Delta |
|---|---|---|
| `pages/course-editor.html` | AI generate step, generate whole part, publish button, visual/JSON mode tabs, step type buttons, collapsible guided sections, assertion rows, add assertion, hints, solution, attempts/difficulty/layer, delete/duplicate/move step, save/cancel. | Current Vue editor has course/theme/part/step CRUD, guided/JSON modes, publish checkbox, and core fields, but lacks AI controls, richer section UI, delete/duplicate/move, and design-density parity. |
| `pages/ai-generator-v2-split.html` | Course selector, theme title, coverage textarea, student level, teacher notes, existing themes, model selector, generate button, tabs for theme/content/preview, part expand/collapse, edit/regenerate per part, add part, accept all, regenerate with comment, save draft, save and generate content, generation log button. | Basic route/view/API foundation exists: scoped route, variant count, pause, teacher comments, variant tabs, JSON preview, and one-variant regeneration. Rich theme/content/preview review, accept/save draft, and per-part editing remain missing. |
| `pages/ai-generator-v1-wizard.html` | Concept tags and per-part accept/edit/regenerate/delete icon controls. | Only concept-tag idea should be borrowed; wizard flow should not be implemented. |
| `pages/live-lesson.html` / `pages/watch-student.html` | Dense live monitoring and watch-state affordances. | Live lesson core works; watch is live-stream placeholder without durable reconstruction/cursor verification. |
| `pages/homework.html` | Homework draft review with group/individual repair framing. | Core teacher draft works; student positive repair framing is missing. |

## Main App Coverage Tree

### 1. Auth, Approval, And Role Routing

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Login screen render | Email, password, submit, password visibility, register link, UA/RU, theme | Login route and password visibility checked in Browser. | Partial | Recheck invalid credentials and exact console errors. |
| Login as teacher | Correct route to `/teacher`; teacher-only nav; notification bell | Repeated Browser checks and smokes use teacher login. | Checked | Keep in smoke baseline. |
| Login as approved student | Correct route to `/student`; student nav; approved guard | Browser checked Masha login to `/student` with student nav/home data. | Checked | Add first-load false-empty regression. |
| Login as unapproved student | 403 handling to `/pending`, email remembered | Registered unique user and re-login routed to `/pending`. | Checked | Add permanent smoke. |
| Register form | Name/email/password, strength bar, submit, switch back to login | Unique registration checked; pending screen checked. | Partial | Invalid/duplicate email and weak-password UX not checked. |
| Pending screen | Email display, steps, return-to-login button | Checked after register and unapproved login. Code check: page is static after registration; teacher approval updates DB only and the pending page does not poll/subscribe/auto-redirect. | Partial/Risky | Decide approval UX: poll and show approved CTA/redirect to login, or introduce a safe pending session for auto-login. |
| Auth theme toggle | Theme button, root theme state, visual change | First pass could not prove functionality on login. | Risky | Inspect `LoginView` theme control and Browser check `data-theme`. |
| Auth language toggle | UA/RU buttons and text replacement | Browser checked login screen: clicking RU does not change visible auth copy/placeholders/buttons. | Risky | Wire login/register/pending screen copy to i18n or remove misleading toggle there. |
| Logout | Profile menu, logout action, route to login, token cleared | Teacher profile menu `🚪 Вийти` checked in Browser and routed to `/login`. | Checked | Check student menu parity. |
| Settings menu items | Two settings buttons in profile menu | Code confirmed duplicate `common.settings` rows in `AppLayout.vue`: one profile-icon row and one gear row both render `Налаштування`, with no handlers. | Risky | Split into distinct Profile/Settings actions only when backed by real destinations. |

### 2. App Layout, Navigation, Theme, I18n, Responsive Chrome

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Teacher topbar navigation | Teacher, users, courses, lesson, homework, analytics links | Used throughout Browser audits. | Checked | Check active classes and mobile hidden nav behavior. |
| Student topbar navigation | Student home link, profile, theme/lang | Used throughout student audits. | Partial | Check no teacher links leak to student. |
| Notification bell | Open dropdown, count, click item routes to correct page | Browser checked clean seed dropdown: six items render; unlock item click routes to `/teacher` and shows unlock panel. Text uses `v-html`. | Partial/Risky | Check empty state and replace/verify safe structured rendering instead of raw HTML strings. |
| Profile dropdown | Open/close outside click, logout, settings placeholders | Logout used; menu observed. | Partial | Check outside-click close and placeholder settings UX. |
| Theme toggle in app layout | Dark/light switch across teacher/student pages | Browser checked: clicking theme changed root `data-theme` to `light` and icon to sun. | Partial | Check persistence and verify code editor remains dark on learning screen. |
| Locale toggle in app layout | UA/RU for nav/core labels, per-user persistence | Browser checked teacher dashboard RU: nav/dashboard keys translate; course/group/domain titles stay Ukrainian/mixed. | Partial | Check persistence and student/auth parity; keep content language separate from UI chrome. |
| Desktop layout | Default viewport for core routes | Many screenshots and Browser checks. Code also suggests layout-shift risk: route-level scroll-to-top, async `v-if` page bodies without skeleton/reserved dimensions, entrance animations, and mounted theme init. | Partial/Risky | Add stable loading/skeleton states on high-risk pages and reduce navigation/first-paint jumps. |
| Narrow viewport | Student locked route; teacher live lesson | Checked for two high-risk pages. | Partial | Add student home/course/learning and teacher dashboard/course editor. |

### 3. Student Home `/student`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Loading/auth restore | No false empty courses/homework during first load | First pass found false empty state before reload. | Risky | Add loading guard and regression check. |
| Stats cards | Streak, completed parts, time, overall progress | Warm state renders. | Partial | Compare values to API/seed for multiple students. |
| Course cards | Assigned courses, progress bar, last active, continue/start buttons | Masha/Petro/Olya checked. | Checked | Check no unassigned course leak. |
| Multi-course student | Python + Web cards for Olya | Browser checked: Olya sees Python and Web Front-end on `/student`. | Checked | Keep as regression for course assignment. |
| Empty course state | No assigned courses | Not checked. | Unchecked | Use pending/unassigned test user or seed variant. |
| Active homework card | Card click and `Виконати` button | Checked. Code confirmed student homework opens in a modal (`selectedHomework` + `BaseModal`) rather than a dedicated task page. | Checked/Risky UX | For multi-task homework, prefer a full homework route/page with task navigation and autosave over modal-only execution. |
| Completed homework list | Submitted card/score shown | Checked. | Checked | Check score display after partial answers. |
| Individual repair homework | Student sees only own repair task | Checked for Masha after teacher publish. | Checked | Add positive framing and retest. |
| Homework empty state | `Нових домашніх завдань немає` after submit | Checked. | Checked | Check when no completed homework exists too. |
| Quick diagnostics card | `Пройти (5 хв)` routes to Python course | Not directly checked. | Unchecked | Decide if card should open diagnostics or course. |
| Achievements | Static badges vs real progress | Visible but not verified as data-backed. | Unchecked | Mark as static or wire to real achievements. |

### 4. Student Course View `/student/course/:courseId`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Course render | Title, description, themes/parts, progress status | Browser checked Masha Python course: completed and in-progress states render. | Checked | Check Web for Olya after locked metadata fix. |
| Completed parts | `Пройдено` state and action behavior | Browser checked: Masha clicked `Повторити` for completed variables part and opened `/student/learn/p_python_variables`. | Checked | Keep regression for old-part accessibility. |
| In-progress parts | `В процесі` state and continue action | Masha Python in-progress object part renders. | Checked | Confirm progress transitions after completion. |
| Not-started available parts | Button and direct route allowed only when prerequisites met | Partially checked by seeded flows. | Partial | Verify first-time part start server-side. |
| Locked parts visible | Locked card, disabled/open request action | Browser checked Olya Web: locked DOM/events part is not visible; only published objects part appears. | Risky | Return safe locked metadata shells and show request-access affordance without exposing unpublished steps. |
| Pending unlock visible | Pending request state, no duplicate request | Petro request flow changes card to `Запит надіслано`; after teacher rejection, card resets to `Заблоковано` + `Запросити доступ` with no rejection explanation. Already-pending seeded state still needs clean reseed proof. | Partial/Risky | Reseed, verify pre-existing pending request renders as pending, and decide whether rejected requests need student-visible feedback. |
| Unlock modal | Open/cancel/submit request, success/duplicate/error | Browser checked Petro: modal opens from locked loops part, submit closes modal and updates card to `Запит надіслано`. | Partial | Check cancel and duplicate/error branches after clean reseed. |
| Direct inaccessible course | 403/redirect/message for unassigned course | Browser checked Petro `/student/course/c_web`: UI remains on course route with `Loading...`, no access-denied message. | Risky | Catch 403/unassigned course and redirect or show a clean no-access state. |
| Draft/no-published steps part | Safe metadata visible without step content | Current filtering hides zero-published-step part. | Risky | Separate locked shell metadata from published steps. |

### 5. Student Learning Screen `/student/learn/:partId`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Explanation step | Code display/editor, run/submit/next behavior | Checked in full Masha flow. | Checked | Check generated-content shape after AI implementation. |
| Example step | Runnable code, terminal output, next behavior | Checked in full Masha flow. | Checked | Check non-runnable snippets once available. |
| Practice step | Starter code, run, submit wrong, submit correct, hints/errors | Checked with Python `KeyError` and success. | Checked | Check JS exercises and assertion variants. |
| Checkpoint step | Options, wrong answer retry, correct answer next | Checked. | Checked | Check text/explain checkpoint when available. |
| Skill gate step | Submit gate answer and complete part | Checked as normal step. | Partial | Implement/check fail-to-repair branching. |
| Repair step | Targeted drills and return to original step | Not implemented as full branch. | Missing | Add orchestration and Browser test. |
| Homework step | In-lesson homework type if used | Not checked. | Unchecked | Verify if seeded/generated content uses StepType HOMEWORK. |
| Run code | Sandbox success/error, terminal, timeout path | Success/error checked for one Python path. | Partial | Check timeout, JS, no-code, malicious code constraints. |
| Submit code | Attempts, result feedback, persistence | Checked for seeded objects flow. | Checked | Check server-owned completion hardening. |
| AI hint | Open modal, fallback, close | Checked; fallback generic/JS-flavored for Python. | Risky | Make fallback language/topic-aware and log generation. |
| Help request | Modal open/cancel/send/success | Send/success checked. | Checked | Check cancel and empty message validation. |
| Teacher reply receipt | Student sees teacher answer/resolution | Teacher resolve checked; student receipt not checked. | Unchecked | Dual-browser or Browser+Playwright check. |
| Watch banner | Shows only while teacher is watching | Appeared without intentional watch in audit. | Risky | Verify socket lifecycle with teacher watch route. |
| Completion modal | Finish part, route back to course | Checked. | Checked | Check after course already completed. |
| Back button | Return to course | Code path exists; not directly checked. | Unchecked | Browser-click from several part states. |
| Locked direct route | 403 handling | Browser checked Olya direct `/student/learn/p_web_dom_events`: renders broken learning shell (`Крок 1 з 0`, loading title, run/submit buttons) instead of access-denied/locked state. | Risky | Catch 403/load failure and redirect to course with locked state or show a clean access screen. |
| Published-only content | Students cannot read draft/unpublished step | Smoke/API evidence. | Checked | Keep with AI-generated drafts. |

### 6. Teacher Dashboard `/teacher`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Overview stats | Active students, groups, help, average progress | Route and dashboard checked. | Partial | Compare values to seed/API. |
| Approval/unlock banner | Visible/dismiss button | Banner visible; dismiss checked in Browser; it removes the banner in-place. | Checked | Check whether dismissal is session-only or should persist. |
| Unlock requests | Approve/reject, list updates, counts | Approve checked earlier; after Petro submitted a request, teacher dashboard showed it; Browser reject removed unlock panel and reduced bell/banner count. | Checked | Check student result after rejection and approve path after clean reseed. |
| Stat cards | Users, live lesson, activity scroll | Browser checked: students routes to `/teacher/users`, online routes to `/teacher/lesson/g_python_a`, help scrolls to activity; lessons card is static. | Checked | Decide whether lessons card should remain static or link to lesson history. |
| Group cards | Start lesson, manage, report buttons | Browser checked first group: start lesson routes to live lesson, manage routes to users, report routes to AI analytics. | Partial | Decide whether `Звіт` should be AI analytics or group-specific report; spot-check non-default groups. |
| Create group modal | Name/course/select students/create/cancel/error | Browser checked: modal opened, courses/students loaded, group name/course/student submitted, modal closed, new group appeared on dashboard. Code check: student checkbox rows show only names, not existing group memberships. | Checked/Risky UX | Check empty name, cancel/escape, duplicate group name, and course reassignment impact. Add group badges beside each student name in create/edit pickers. |
| Create course modal | Title/icon/description/create/cancel/error | Browser checked via dashboard quick-action tile: modal opened, title/description submitted, modal closed, course appeared in `/teacher/courses`. | Checked | Check empty title/duplicate validation and cancel/escape behavior. |
| Quick actions | Create course, course editor, AI generator, homework | Create-course works; edit-content routes to `/teacher/courses`; homework routes to `/teacher/homework`; `AI Генерація` now routes to `/teacher/ai-generator`. Tiles are clickable `div`s without button/link semantics. | Partial/Risky | Consider semantic buttons/links for accessibility/key activation. |
| Activity feed | Data correctness, safe rendering | Visible; HTML/string risk noted. | Risky | Replace/verify structured notifications/activity. |
| Heatmap | Rendering and meaning | Visible in route checks. | Partial | Compare to progress data and responsive layout. |

### 7. Teacher Users And Groups `/teacher/users`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Pending students | List, activate, success, count update | Checked. | Checked | Check multiple approvals and no pending state. |
| Active students | Cards, statuses, group names | Active student cards already show group badges via `groupsForStudent(student.id)`, but edit-group membership picker still shows avatar/name only. | Partial | Reuse the group-badge pattern inside group create/edit student pickers. Check filter/sort if introduced. |
| Group list | Members, course labels, action buttons | Visible. | Partial | Check each group state/course assignment. |
| Edit group | Name, course select, checkboxes, save/cancel | Checked save. | Checked | Check cancel/no-change and validation. |
| Start lesson | Route to `/teacher/lesson/:groupId` | Not directly clicked here. | Partial | Check from every group type. |
| Course builder button | Route to `/teacher/courses` | Indirectly checked. | Partial | Click from group card. |
| Create group | If dashboard modal or users route supports it | Dashboard has modal; users route edit only. | Unchecked | Decide one canonical create surface. |

### 8. Manual Course Editor `/teacher/courses`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Load/refresh courses | Refresh button and loading state | Browser checked: refresh kept Python/course/step data visible. | Checked | Keep as regression for editor load. |
| Select course | Python/Web course tabs/cards | Checked. | Checked | Check empty course list if no courses. |
| Edit course | Title/icon/description/save | Browser checked no-change course save and success banner. | Partial | Check changed value persists and validation/error branches. |
| Create theme | Input + create button | Browser checked: button disabled when empty, enabled after title, created `QA Theme 0605`, success banner shown. | Checked | Check duplicate/validation branch if needed. |
| Select/create part | Theme part list, new part input, create | Browser checked: created `QA Part 0605` under new theme and selected empty part. | Checked | Check order handling and empty-title validation if needed. |
| Edit part | Title/steps count/save | Partially checked. | Partial | Check saved value persists. |
| Create step | Create button, empty step defaults | Browser checked: `+ Крок` created draft step with `Новий крок` default. | Checked | Check type-specific defaults after changing step type. |
| Select step | Step list selection and active styling | Checked. | Checked | Check long lists/scroll. |
| Step type select | Explanation/example/practice/checkpoint/skill gate/repair/homework | Browser checked changing a draft step to `PRACTICE` and saving. | Partial | Check guided defaults/fields for the remaining step types. |
| Published checkbox | Toggle draft/published and student visibility | Browser checked publishing a newly created draft step in editor; student visibility still relies on smoke/API evidence. | Partial | Browser-check publish/unpublish against student route after implementation fixes. |
| Guided editor | Text/code/question/options/answer/starter/hints/solution/assertions | Browser checked constructor recovery after invalid JSON: entered text, saved, success banner shown, generated JSON included text. | Partial | Save each relevant type and compare with design's richer section UI. |
| JSON editor | Content/exercise JSON, invalid JSON handling | Browser checked invalid `contentJson` shows `Контент: JSON має бути валідним`; recovery via constructor mode works. | Checked | Check invalid `exerciseJson` branch. |
| Delete step | Design has delete control; Vue editor lacks it. | Browser/design check confirmed no `Видалити` control in live editor. | Missing | Decide whether v1 needs delete or only create/edit. |
| Duplicate step | Design has duplicate control; Vue editor lacks it. | Browser/design check confirmed no `Дублювати` control in live editor. | Missing | Add after content model safety rules. |
| Move/reorder step | Design has move control; Vue editor lacks it. | Browser/design check confirmed no move/reorder control in live editor. | Missing | Add order update endpoint/UI if needed. |
| Delete/duplicate/reorder assertions | Design has richer assertion rows; Vue guided editor has simpler text fields. | Browser/design check confirmed no add-assertion row/control; current editor has multiline include fields only. | Partial/Missing | Decide exact assertion editor model. |
| AI buttons | Generate/regenerate/accept content | Editor header links to scoped course AI generation, but inline step/part generate/regenerate/accept controls are still absent. | Partial/Missing | Implement editor-level AI action bar and accept-to-draft flow. |
| Design alignment | New `pages/course-editor.html` target | Current editor simpler. | Risky | Redesign after AI foundation. |

### 9. AI Generator `/teacher/ai-generator`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Route/nav entry | Teacher route and navigation item | `/teacher/ai-generator` and `/teacher/courses/:courseId/generate` exist; topbar and dashboard quick action route to generator. Browser checked topbar; smoke checked dashboard. | Checked | Keep analytics route separate from generator route. |
| Scope input | Course/language/theme/topic/teacher notes | Scoped URLs pass course/theme/part IDs; UI has teacher comments, variant count, and pause. Rich course/theme/topic/level/model fields from design are not implemented. | Partial | Implement the full `ai-generator-v2-split.html` scope panel in P-01/P-02 slices. |
| P-01 theme plan | Generate/regenerate with comments | Missing endpoints/UI. | Missing | Add teacher-only endpoint and UI. |
| Part review | Concept tags, status, edit/regenerate per part | Design exists; v1 tags reference only. | Missing | Use split design, borrow tags only. |
| P-02 part content | Explanation/examples/practice/checkpoints | Missing endpoints/UI. | Missing | Generate draft unpublished steps. |
| P-03 exercises | Layer/difficulty/assertions/hints/solutions | Missing endpoints/UI. | Missing | Add after P-01/P-02. |
| P-04 skill gates | 3-5 prerequisite checks | Missing endpoints/UI. | Missing | Add gate schema and review. |
| P-05 repair drills | 5 targeted repair drills and return target | Missing endpoints/UI. | Missing | Add repair schema and UI. |
| Accept/save drafts | Create Theme/CoursePart/Step drafts transactionally | Missing. | Missing | Keep all steps unpublished. |
| Generation logging | PromptVersion/model/input/output/result | Generation-set variants write `GenerationLog` with active prompt version, model, input/output, comments, status, and variant index. Other AI calls still do not universally log. | Partial | Extend logging to homework/diagnose and P-01..P-05 services before trusting analytics. |

### 10. Live Lesson `/teacher/lesson/:groupId`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Active lesson render | Timer, group/course, state counts | Checked. | Checked | Check no active session/start state. |
| Back/end top control | Back to dashboard/finish semantics | Summary end checked; top back/end not deeply checked. | Partial | Click top `Завершити`/back control. |
| Student cards | Active/stuck/help/idle, attempts/time/error | Checked with seeded states. | Checked | Check real-time status updates from student route. |
| Observe buttons | Route to watch student | Route checked separately. | Partial | Click from several card states. |
| Help panel | Empty, request, reply, resolve | Request/reply/resolve checked. | Checked | Check multiple simultaneous help requests. |
| Error patterns | Counts and labels | Visible; not data-verified. | Partial | Compare to submissions/help messages. |
| Repair modal | Open/cancel/select/launch | Open/cancel checked; duplicate empty option found; launch not checked. | Partial/Risky | Remove duplicate option and verify launch effect. |
| Summary modal | Open/close/end/homework transition | Checked. | Checked | Check already-ended lesson summary. |
| End lesson | `POST /lessons/end/:sessionId`, status closed | Checked. | Checked | Check idempotent/reopen/start next lesson. |
| Mobile layout | Narrow viewport no overflow but compressed | Checked. | Partial | Consider single-column layout. |

### 11. Watch Student `/teacher/watch/:id`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Route from observe | Student name/query passed | Route manually opened; observe click not fully checked. | Partial | Click from live lesson card. |
| Live workspace | Code textarea updates from student socket | Placeholder without active stream. | Partial | Dual-browser check active student workspace update. |
| Console/output panel | Shows student run output/errors | Placeholder/static not deeply checked. | Partial | Trigger student run and verify teacher view. |
| Teacher cursor overlay | Teacher cursor broadcast to student | Not checked. | Unchecked | Dual-browser socket check. |
| Student cursor | Student cursor visible to teacher | Not checked. | Unchecked | Dual-browser socket check. |
| Resolve help | Button emits/returns to lesson | Shell exists; not fully verified. | Partial | Check with active help request. |
| Close watch | Return to live lesson | Shell exists; not fully verified. | Partial | Click and verify route. |
| Offline/no stream state | Clear waiting state | Placeholder exists but not product-polished. | Risky | Make explicit offline/waiting copy. |
| Durable reconstruction | Restore last workspace after reconnect | Missing. | Missing | Implement lower priority. |

### 12. Homework `/teacher/homework` And Student Homework

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Draft load | Group context, lesson data, group tasks, individual tasks | Checked. | Checked | Check invalid/unknown groupId. |
| Regenerate/reload | `Оновити з уроку`, `Перегенерувати все` | Browser checked `Перегенерувати все`: reloads draft and shows `Чернетку оновлено з даних останнього уроку.`; code shows it does not call AI. | Partial/Risky | Rename if it is only reload, or wire real regeneration/logging. Check top `Оновити з уроку` separately. |
| Add group task | Adds editable task and updates summary | First pass checked add; second checked duplicate/delete. | Checked | Check new task persisted after publish. |
| Inline edit | Title/prompt/code/answer editing | Title checked; other fields not all checked. Code check: homework code fields are plain textareas; displayed student code uses `<pre>` with `white-space: pre-wrap`, so real newline characters render, but literal escaped `\n` strings are not normalized and there is no syntax highlighting. | Partial/Risky UX | Edit prompt/code/answer and publish. Add a shared code-display/editor component that normalizes escaped newline payloads where appropriate and provides syntax highlighting. |
| Duplicate/delete group task | Summary changes correctly | Checked. | Checked | Check individual delete. |
| Individual task edit/delete | Title/prompt/code/delete | Visible; not all actions checked. | Partial | Delete one individual task and verify privacy. |
| Expected answer details | Expand/collapse and edit answer | Browser checked first details summary expands expected-answer area. | Partial | Edit answer and publish/verify student-visible behavior. |
| Deadline | Date/time edit and publish payload | Date/time controls visible; attempted time edit did not produce visible `20:30` confirmation in snapshot. | Partial/Risky | Change deadline with a reliable control path and verify student display/payload. |
| Reset changes | `Скинути зміни` reloads draft | Browser checked after editing first title: reset removed changed title and restored draft. | Checked | Keep as regression for draft editing. |
| Publish | Success message and student visibility | Checked. | Checked | Check duplicate publish behavior. |
| Student submit | Fill answers, submit, completed row | Checked and smoke passed. Student completion currently happens inside the home-page modal. | Checked/Risky UX | Check partial/empty answers policy and move execution to a dedicated homework page if multi-task workflow remains primary. |
| Student repair privacy | Sees only own individual task | Checked and smoke privacy covers task filtering. | Checked | Add positive framing. |
| AI trace | Generated vs edited, `GenerationLog` id | Missing. | Missing | Add after AI logging foundation. |

### 13. AI Analytics `/teacher/analytics/ai`

| Subcase | Controls/States To Cover | Current Evidence | Status | Next Check |
|---|---|---|---|---|
| Route render | Header, filters, charts, table | Checked route renders. | Checked | Recheck with real logs after pipeline. |
| Filter selects | Time range/model/version controls | Browser checked: group/time selects can change selected option, but charts/table remain static/fallback; no filtering handler exists. | Risky | Wire filters to real query/state or remove until meaningful. |
| Empty data | No prompt versions/logs | Browser/code checked: clean seed still shows fallback chart values like `v1 (68%)` instead of empty state. | Risky | Show explicit empty state until real `GenerationLog` data exists. |
| Real log data | Charts/table from `GenerationLog` | Missing. | Missing | Seed or create logs after AI pipeline. |
| Prompt version comparison | Versions/models quality comparison | Visual shell only. | Missing/Risky | Wire prompt runtime/logging first. |
| Navigation from groups/dashboard | Report/analytics links | Some routes checked. | Partial | Click all entry points. |

### 14. Backend/API Functional Coverage

| Module | Cases To Cover | Current Status | Next Check |
|---|---|---|---|
| Auth | login/register/me, unapproved handling, duplicate email, bad password | Partial/checked happy paths | Add duplicate/invalid tests. |
| Students | pending/approve/groups/create/update/dashboard/notifications/my-progress | Partial/checked | Add create group and notification route tests. |
| Courses | student list/detail/part/progress/submit, teacher CRUD | Partial/checked | Harden progress endpoint and locked metadata. |
| Progress | request/approve/reject/pending/me/student | Partial | Check reject + duplicate request + role boundaries. |
| Lessons | live/start/end/summary/context/presence | Partial/checked | Check start/no active, idempotent end, presence updates. |
| Help | open/create/answer | Checked core | Check student receipt and multi-request behavior. |
| Homework | draft/create/course/student/submit/privacy | Checked core | Check invalid group/course and empty answers. |
| Prompts | homework/diagnose/analytics/generation sets | Partial/risky. Generation-set endpoints write logs and use active prompt versions; homework/diagnose still use hardcoded prompts. Config check: root `.env` has `GEMINI_API_KEY`, but `apps/api/.env` does not; API startup reads process env from the API workspace path, so `AiService` warns and falls back. | Replace remaining hardcoded prompts, add P-01 to P-05, and extend logging to every AI call. Add/copy API runtime env or explicitly load root env; do not silently use fallback when a key exists in the repo root only. |
| Sandbox | run Python/JS, timeout, filesystem/network limits | Partial | Add stricter production isolation tests. |

## Cross-Cutting Product Requirements

| Requirement | Current State | Status | Next Work |
|---|---|---|---|
| One teacher manages groups and individuals | Group model supports one-person group concept in docs; UI handles groups. | Partial | Verify group-of-one UX. |
| Assign programming language/course per student/group | Group course assignment works. | Checked | Check reassignment impact on student home. |
| Progress stored and resume supported | Stored progress works for seeded flows. | Partial | Fix first-load home race and server-owned completion. |
| Next part unlocks after finishing | Completion works for one seeded part. | Partial/Risky | Fix locked/pending semantics. |
| Old parts accessible | Completed parts visible/openable in course view. | Partial | Browser-check completed direct route. |
| Teacher sees current problems | Dashboard/live help/stuck states exist. | Checked | Improve data accuracy and notification safety. |
| Teacher can answer help notifications | Live help reply works. | Checked | Check student receives answer. |
| AI can generate answer/hint | Student AI hint fallback works; teacher-generated help not wired. | Partial/Missing | Log/wire diagnosis/help generation. |
| AI creates course structure/content | Basic generator route and variant history exist, but no accepted theme/part/step draft creation yet. | Partial/Missing | Implement P-01/P-02/P-03 pipeline and accept/save draft workflow. |
| Ukrainian/Russian UI | Partial. | Risky | Fix auth/app i18n toggles and hardcoded strings gradually. |
| Competitions | Not implemented. | Missing/later | Keep lower priority until core loops stable. |

## User Findings Follow-Up (2026-06-05)

| User Finding | Evidence | Finding | Impact | Next |
|---|---|---|---|---|
| API logs `GEMINI_API_KEY is not set` although root `.env` has a key | Root `.env` contains `GEMINI_API_KEY`; `apps/api/.env` does not. Runtime API startup printed `WARN [AiService] GEMINI_API_KEY is not set...`. | Runtime config split is causing AI fallback mode. | Teacher may think real AI is active while homework/diagnostics use fallback mock data. | Put the key in `apps/api/.env` or explicitly load the root env for API startup; add a visible config health signal for AI mode. |
| Student homework opens as a modal | Browser `/student` screenshot `test-results/browser-screenshots/teach-platform-user-finding-student-home-before-homework-modal.png`; clicking `Виконати` kept URL `/student` and opened dialog screenshot `test-results/browser-screenshots/teach-platform-user-finding-student-homework-modal.png`. | Modal is working but uncomfortable for longer homework. | Student loses a sense of task progress and the home page becomes overloaded. | Add a dedicated `/student/homework/:id` style route with task navigation, autosave, submit confirmation, and return-to-home state. |
| Group creation should show each student's existing groups | Browser screenshot `test-results/browser-screenshots/teach-platform-user-finding-create-group-no-membership-chips.png`; scoped modal DOM lists checkbox labels only (`Маша К.`, `Оля`, `Петро`, etc.). `TeacherUsersView.vue` active cards already have `groupsForStudent(student.id)` badges. | Membership context exists elsewhere but not where assignment decisions happen. | Teacher can accidentally over-assign or miss group conflicts while creating/editing groups. | Reuse group chips beside names in create/edit membership pickers. |
| Homework/code fields do not recognize `\n` well and lack syntax highlight | Student homework modal screenshot `test-results/browser-screenshots/teach-platform-user-finding-student-homework-modal.png` shows literal `\n` in snippets; code fields have dark blocks but no syntax highlighting. | Real newline characters render, but literal escaped `\n` is not normalized and code is not highlighted. | Code tasks are harder to read, especially for Web/JS/Python snippets and generated content. | Introduce shared code editor/display components with syntax highlighting and newline normalization rules. |
| Top-right menu shows duplicate `Налаштування` | Browser screenshot `test-results/browser-screenshots/teach-platform-user-finding-duplicate-settings.png`; DOM excerpt contains `button "👤 Налаштування"` and `button "⚙️ Налаштування"`. | Confirmed placeholder/label duplication. | Looks broken and weakens trust in the chrome. | Keep one real Settings item, or split into implemented Profile and Settings destinations. |
| Approved registered student sees no change after teacher approval | Browser screenshots `test-results/browser-screenshots/teach-platform-user-finding-pending-before-approval.png` and `test-results/browser-screenshots/teach-platform-user-finding-pending-after-approval-still-static.png`; API approved dummy account to `ACTIVE`, but `/pending` still showed `Акаунт очікує підтвердження` after waiting. | Approval is backend-only from the student's perspective. | Student waits on a stale pending screen after approval. | Recommended first pass: pending page polls approval status and then shows/redirects to login; auto-login requires a separate safe pending-session design. |
| UI sometimes jumps to top-left then expands | Router always scrolls to top; several pages render async `v-if` bodies without reserved dimensions; animations and mounted theme init can add first-paint movement. | Plausible cross-cutting visual stability issue. | App feels less stable, especially on route changes and initial auth restore. | Add stable loading shells/reserved dimensions on student home, course, learning, teacher dashboard, homework; limit entrance animations on frequently visited operational screens. |

## Current Highest-Value Audit Batches

1. Student access correctness:
   locked card visibility, pending unlock visibility, unlock request modal,
   direct locked route handling, first-load home loading guard.
2. Teacher dashboard controls:
   reject unlock, banner dismiss, create course modal, create group modal,
   every quick action/stat/group button.
3. Course editor exhaustive controls:
   create/edit/save course/theme/part/step, all step types, publish toggle,
   JSON invalid/error state, design mismatch ledger.
4. Learning screen uncovered branches:
   completed-part reopen, JS exercise, timeout/no-code sandbox,
   teacher reply receipt, watch banner lifecycle, back button.
5. Analytics/settings/chrome:
   theme/i18n persistence, analytics filters, empty log state, profile
   placeholder settings, mobile routes beyond live lesson.

## Relation Log

```text
User question -> asks whether every functional part/button was covered -> evidence says no -> create this coverage tree before claiming completeness
idea.txt -> AI-generated course/theme/part workflow is primary product path -> app has only manual editor plus homework/diagnose AI -> mark AI generator as missing, not merely unchecked
Router -> 12 implemented frontend routes plus missing selected AI generator route -> coverage must be route/state/control based -> use this file as Browser audit checklist
UI code inventory -> buttons/inputs/selects across AppLayout, LoginView, StudentHomeView, CourseView, LearningView, TeacherDashboardView, TeacherUsersView, TeacherCoursesView, LiveLessonView, WatchStudentView, HomeworkView, AiAnalyticsView -> previous audit covered many but not all controls -> continue by batches
Existing UI audit -> confirms high-risk student locked/pending and AI analytics issues -> coverage order should prioritize correctness over cosmetic/full-click completeness
Teacher dashboard -> Browser `/teacher` before/after screenshots `test-results/browser-screenshots/teach-platform-coverage3-dashboard-before-controls.png` and `test-results/browser-screenshots/teach-platform-coverage3-dashboard-after-dismiss.png` -> approval banner dismiss button count was 1 and banner text disappeared without route change -> banner control works in-session -> decide whether dismiss state needs persistence
Teacher dashboard -> Browser `/teacher` DOM after banner dismiss -> no `Відхилити`, `Схвалити`, or unlock-request text visible -> reject unlock cannot be verified from current dashboard state -> recreate/request unlock state before marking reject checked
Teacher dashboard -> Browser tile click for `Створити курс` plus screenshots `test-results/browser-screenshots/teach-platform-coverage3-create-course-after-cua.png`, `test-results/browser-screenshots/teach-platform-coverage3-create-course-after-submit.png`, `test-results/browser-screenshots/teach-platform-coverage3-created-course-in-editor.png` -> modal opened only when activating the visible tile area, submitted `QA Course 0605`, and the course appeared in `/teacher/courses` -> create-course happy path works, but quick actions need semantic button/link affordances -> audit remaining quick actions and keyboard accessibility
Teacher dashboard -> Browser `+ Нова група` with screenshots `test-results/browser-screenshots/teach-platform-coverage3-create-group-modal.png` and `test-results/browser-screenshots/teach-platform-coverage3-create-group-after-submit.png` -> modal opened, course select and student checkboxes loaded, submitted `QA Group 0605` with Python/Masha, and the group appeared on `/teacher` -> create-group happy path works -> check validation/cancel/duplicate and student assignment side effects
Teacher dashboard -> Browser quick-action screenshots `test-results/browser-screenshots/teach-platform-coverage3-quick-edit-content.png`, `test-results/browser-screenshots/teach-platform-coverage3-quick-ai-generation.png`, `test-results/browser-screenshots/teach-platform-coverage3-quick-homework.png` -> `Редагувати контент` routed to `/teacher/courses`, `Домашня робота` routed to `/teacher/homework`, and `AI Генерація` routed to `/teacher/analytics/ai` -> quick action destinations mostly work, but AI generation is mislabeled/misrouted relative to the new generator design -> add a real AI generator route/action
Teacher dashboard -> Browser stat-card screenshots `test-results/browser-screenshots/teach-platform-coverage3-stat-students.png`, `test-results/browser-screenshots/teach-platform-coverage3-stat-online.png`, `test-results/browser-screenshots/teach-platform-coverage3-stat-help-scroll.png`, `test-results/browser-screenshots/teach-platform-coverage3-stat-lessons.png` -> students card routed to `/teacher/users`, online card routed to `/teacher/lesson/g_python_a`, help card kept `/teacher` and scrolled to activity, lessons card stayed on `/teacher` without scroll -> stat controls match current code, with lessons as static information -> decide if static lessons card is intended
Teacher dashboard -> Browser group-button screenshots `test-results/browser-screenshots/teach-platform-coverage3-group-start-lesson.png`, `test-results/browser-screenshots/teach-platform-coverage3-group-manage.png`, `test-results/browser-screenshots/teach-platform-coverage3-group-report.png` -> first group `▶ Почати урок` routed to `/teacher/lesson/g_python_a`, `Керувати` routed to `/teacher/users`, and `Звіт` routed to `/teacher/analytics/ai` -> representative group-card routing works -> confirm whether report should become group-specific analytics
Auth/layout -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-logout-to-login.png` -> teacher profile menu exact logout control was `🚪 Вийти`, not plain `Вийти`; clicking it routed to `/login` -> teacher logout works -> check student menu parity and whether settings menu items should be functional
Student home/course -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage3-student-home-masha.png` and `test-results/browser-screenshots/teach-platform-coverage3-student-masha-python-course.png` -> approved student Masha logged in to `/student`; Python course view showed completed parts and an in-progress object part with no locked/pending state -> normal student course states render -> use Petro/Olya for pending/locked-specific evidence
Student course -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-student-completed-part-repeat.png` -> Masha clicked `Повторити` on a completed variables part and landed on `/student/learn/p_python_variables` with the learning screen loaded -> old completed parts are accessible -> keep as regression for resume/history behavior
Student course -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-student-petro-python-course.png` -> Petro's loops part initially showed `Заблоковано` plus `Запросити доступ` in the current DB state -> pre-existing pending-state rendering still needs clean reseed proof -> verify active `UnlockRequest` joins into course progress UI
Student course -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage3-student-petro-unlock-modal.png` and `test-results/browser-screenshots/teach-platform-coverage3-student-petro-unlock-after-submit.png` -> locked loops part opened unlock modal, `Надіслати запит` closed it, and the card changed to `Запит надіслано` -> request submit happy path works -> check cancel, duplicate, and teacher-side reflection
Student home/course -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage3-student-home-olya.png` and `test-results/browser-screenshots/teach-platform-coverage3-student-olya-web-course.png` -> Olya sees both Python and Web on home, but Web course shows only the published objects part and hides the locked DOM/events part entirely -> multi-course assignment works, locked metadata visibility is wrong/risky -> return locked part shell metadata while keeping unpublished step content hidden
Student learning -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-student-olya-direct-locked-route.png` -> direct locked route `/student/learn/p_web_dom_events` shows a broken learning shell with loading title, `Крок 1 з 0`, and run/submit buttons -> locked-route error handling is wrong/risky -> catch 403/no-steps and show clean locked/access-denied UI
Teacher dashboard -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-teacher-dashboard-petro-unlock-request.png` -> after Petro sent unlock request, `/teacher` banner listed `1 запит на розблокування`, bell count became 4, and unlock panel showed Petro requesting `Цикли while та for` with `Відхилити` and `Розблокувати` -> teacher-side unlock reflection works -> check reject/approve effects and notification dropdown item behavior
Teacher dashboard -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-teacher-dashboard-after-reject-unlock.png` -> clicking `Відхилити` removed the unlock panel, removed the `1 запит на розблокування` banner text, and bell count returned from 4 to 3 -> teacher reject action works on dashboard -> verify Petro-side rejected state
Student course -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-student-petro-after-reject.png` -> after teacher rejected the unlock request, Petro's loops card returned to `Заблоковано` plus `Запросити доступ`; no rejected/reason state was shown -> rejection is reflected as a reset, but student feedback is thin -> decide if rejected unlocks need explicit status/message
Student course -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage3-student-petro-unassigned-web-course.png` -> Petro navigated directly to unassigned `/student/course/c_web` and saw only `Loading...` plus back link, with no no-access/error state -> unassigned-course route handling is wrong/risky -> catch 403 and show or route to a clear access boundary
Course editor -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage4-course-editor-start.png` after clean reseed -> `/teacher/courses` loads with course tabs, course fields, theme/part controls, selected step, publish checkbox, `Конструктор`/`JSON` tabs, and guided text/code/checkpoint/practice fields -> baseline editor surface exists -> continue control-by-control audit against `pages/course-editor.html`
Course editor -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-course-editor-after-refresh.png`, `test-results/browser-screenshots/teach-platform-coverage4-course-editor-after-create-theme.png`, `test-results/browser-screenshots/teach-platform-coverage4-course-editor-after-create-part.png`, `test-results/browser-screenshots/teach-platform-coverage4-course-editor-after-create-step.png` -> refresh preserved course/step data, no-change save showed `Курс збережено.`, creating `QA Theme 0605`, `QA Part 0605`, and a draft step worked -> editor CRUD happy path works for create theme/part/step -> check JSON invalid state, step type/publish save, and design-missing controls
Course editor -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-course-editor-invalid-json.png`, `test-results/browser-screenshots/teach-platform-coverage4-course-editor-guided-step-save.png`, `test-results/browser-screenshots/teach-platform-coverage4-course-editor-generated-json.png` -> invalid `contentJson` showed `Контент: JSON має бути валідним`; switching back to `Конструктор`, setting type `PRACTICE`, publishing, and saving worked; generated JSON contained `Audit step text` -> JSON validation and guided recovery work -> check invalid `exerciseJson` and remaining step types
Course editor -> Browser screenshot `test-results/browser-screenshots/teach-platform-coverage4-course-editor-design-absence.png` plus DOM term check -> live editor lacks `Згенерувати`, `Перегенерувати`, `Дублювати`, `Видалити`, move/reorder, difficulty/layer/attempts, add-assertion, hints/solution, and collapsible section controls from `pages/course-editor.html` -> design parity gap is real, not just stale doc wording -> implement after AI/editor model decisions
Notifications -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-notification-dropdown-open.png` and `test-results/browser-screenshots/teach-platform-coverage4-notification-unlock-click.png` -> teacher bell opened six notification items; clicking the Petro unlock item routed from `/teacher/courses` to `/teacher` and showed the unlock panel -> unlock notification routing works -> raw `v-html` notification text remains a safety/structure risk
Course area first slice -> commits `1486f04`, `9801fc0`, `d205f60`, `93cb7fb`, `cbd9a5e`, `14144a2`, `779210d` -> `/teacher/courses`, `/teacher/courses/:courseId`, `/teacher/courses/:courseId/edit`, `/teacher/ai-generator`, and `/teacher/courses/:courseId/generate` exist; generation sets store default 3 variants, one-variant regeneration appends history, and dashboard/topbar links route to the generator -> first-slice foundation is verified, but P-01/P-02/P-03/P-04/P-05 real content generation and accept/save drafts remain next-plan work
Course area verification -> `npm run typecheck --workspace apps/api`, `npm run typecheck --workspace apps/web`, `npx playwright test e2e/teacher-course-area.smoke.spec.ts`, `npx playwright test e2e/teacher-courses.smoke.spec.ts`, `npx playwright test e2e/api-role-boundaries.smoke.spec.ts`, and `npm run smoke` all passed on 2026-06-06 -> use first-slice plan checklist as current verification record
Chrome -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-chrome-before-toggle.png`, `test-results/browser-screenshots/teach-platform-coverage4-chrome-after-theme.png`, `test-results/browser-screenshots/teach-platform-coverage4-chrome-after-ru.png` -> theme button changed root `data-theme` from default/dark to `light` and icon from moon to sun; RU toggle translated nav/dashboard labels (`Учитель`, `Курсы`, `Панель учителя`, `Мои группы`) while course/group/domain titles stayed Ukrainian/mixed -> app chrome theme and partial i18n work -> check persistence plus student/auth surfaces
Auth -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-login-before-ru.png` and `test-results/browser-screenshots/teach-platform-coverage4-login-after-ru.png` -> login screen RU button leaves Ukrainian tagline/placeholders/buttons unchanged (`Платформа для навчання програмуванню`, `Електронна пошта`, `Увійти`, `Зареєструватися`) and no Russian equivalents appear -> auth i18n toggle is currently misleading/broken -> wire auth copy to i18n or hide toggle on auth until supported
AI analytics -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-ai-analytics-start.png` and `test-results/browser-screenshots/teach-platform-coverage4-ai-analytics-after-filters.png` plus `AiAnalyticsView.vue` evidence -> clean seed renders fallback/static chart values (`v1 (68%)`, prompt v1/v2/v3 lines) and filter selects change selected labels to Web/week but do not change chart/table data -> analytics filters are no-op and empty-data state is misleading -> wire to real `GenerationLog` queries or show an explicit empty state
Homework -> Browser screenshots `test-results/browser-screenshots/teach-platform-coverage4-homework-start.png`, `test-results/browser-screenshots/teach-platform-coverage4-homework-answer-open.png`, `test-results/browser-screenshots/teach-platform-coverage4-homework-edited-before-reset.png`, `test-results/browser-screenshots/teach-platform-coverage4-homework-after-reset.png`, `test-results/browser-screenshots/teach-platform-coverage4-homework-after-regenerate.png` -> expected-answer details expanded, edited first title was reset by `Скинути зміни`, and `Перегенерувати все` reloaded draft with `Чернетку оновлено з даних останнього уроку.`; deadline time edit was not visibly confirmed -> draft reset/regenerate controls mostly work, but `Перегенерувати все` is a reload and deadline editing needs payload/student verification
API config -> runtime API startup plus env-file check -> root `.env` has `GEMINI_API_KEY`, `apps/api/.env` lacks it, and server printed `WARN [AiService] GEMINI_API_KEY is not set...` -> warning is explained by workspace-local env loading -> real AI may silently fall back to mock data -> add/copy API runtime env or load root env intentionally and expose AI config health
Student homework -> Browser screenshots `test-results/browser-screenshots/teach-platform-user-finding-student-home-before-homework-modal.png` and `test-results/browser-screenshots/teach-platform-user-finding-student-homework-modal.png` -> clicking `Виконати` kept URL `/student` and opened a large dialog with all five tasks -> modal-based homework is implemented but awkward for multi-task work -> create a dedicated student homework route/page with task navigation/autosave
Teacher group assignment -> Browser screenshot `test-results/browser-screenshots/teach-platform-user-finding-create-group-no-membership-chips.png` and scoped modal DOM -> dashboard create-group modal renders checkbox plus student name only, while users page active cards already know `groupsForStudent(student.id)` -> teacher lacks membership context exactly while assigning students -> show current group chips beside names in create/edit pickers
Homework/code formatting -> Browser student homework modal screenshot `test-results/browser-screenshots/teach-platform-user-finding-student-homework-modal.png` plus DOM -> code snippets display literal `\n` and have no syntax highlighting -> code tasks can look wrong or hard to read -> add shared code editor/display with highlighting and newline normalization
App chrome -> Browser screenshot `test-results/browser-screenshots/teach-platform-user-finding-duplicate-settings.png` and DOM -> profile dropdown contains `👤 Налаштування` and `⚙️ Налаштування` with no real behavior -> menu looks unfinished -> remove duplicate placeholder or make distinct implemented Profile/Settings actions
Approval flow -> Browser screenshots `test-results/browser-screenshots/teach-platform-user-finding-pending-before-approval.png` and `test-results/browser-screenshots/teach-platform-user-finding-pending-after-approval-still-static.png` plus API approval result `ACTIVE` -> newly approved student still sees static `/pending` with `Акаунт очікує підтвердження` -> onboarding feels stuck -> pending screen should poll/subscription-check approval and redirect/show login CTA; auto-login needs separate safe pending-session design
Visual stability -> router scroll behavior, async `v-if` page bodies without reserved dimensions, entrance animations, and mounted theme init all create plausible first-paint/navigation movement -> user reports UI jumping between pages -> perceived instability -> add stable loading shells/reserved dimensions and reduce operational-screen entrance motion
```
