# 15 — Page Schema & Navigation Map

This document defines every page of the platform, its purpose, what's on it, and how pages connect. This is the spec for HTML design prototypes.

---

## Navigation Structure

```
┌─ Login ─────────────────────────────────────────────────────┐
│  └─ Registration                                            │
└─────────────────────────────────────────────────────────────┘
         │ (after auth, route by role)
         ▼
┌─ STUDENT ───────────────────────────────────────────────────┐
│  Home (My Courses)                                          │
│    └─ Course View (theme list + progress + locks/unlocks)   │
│         └─ Learning Screen (steps, code, practice)          │
│              ├─ Skill Gate (prerequisite check)             │
│              └─ Repair Practice (targeted drills)           │
│  Diagnostic (5-min assessment)                              │
│  Competition (live challenge)                               │
│  Profile & Settings                                         │
└─────────────────────────────────────────────────────────────┘

┌─ TEACHER ───────────────────────────────────────────────────┐
│  Dashboard (groups, stats, notifications)                   │
│    ├─ Group Management (students, approvals)                │
│    ├─ Course Builder (themes/parts/steps editor)            │
│    │    └─ AI Content Generator                             │
│    ├─ Homework Builder (group + individual)                 │
│    ├─ Live Lesson Dashboard (real-time student tracking)    │
│    │    ├─ Watch Student (live screen & cursor mirroring)   │
│    │    └─ Stop & Repair (launch group repair round)        │
│    ├─ AI Analytics (prompt versioning & metrics)            │
│    └─ Lesson Summary (post-lesson report)                   │
│  Competition Control (create, run, results)                 │
│  Profile & Settings                                         │
└─────────────────────────────────────────────────────────────┘
```

---

## Page Definitions

### Page 1: Login (`/login`)

**Purpose:** Authentication entry point.

| Element | Detail |
|---|---|
| Logo + app name | "SkillForge" or similar, centered |
| Email field | Standard input |
| Password field | With show/hide toggle |
| Sign In button | Primary accent |
| "Create account" link | → Registration |
| Language toggle | 🇺🇦 UA / RU, bottom corner |
| Background | Dark gradient with subtle animated particles or glow |

**Behavior:** After login → redirect to Student Home or Teacher Dashboard based on role.

---

### Page 2: Registration (`/register`)

**Purpose:** New student account creation.

| Element | Detail |
|---|---|
| Email field | |
| Password field | With strength indicator |
| Display name field | |
| Register button | Primary accent |
| "Already have account" link | → Login |
| Language toggle | Same as login |

**Post-registration:** Shows "waiting for teacher approval" state with a friendly illustration.

---

### Page 3: Student Home (`/student`)

**Purpose:** Student's dashboard — see courses, progress, continue learning.

| Element | Detail |
|---|---|
| Header | Logo, profile dropdown, language toggle |
| Welcome message | "Привіт, {name}! 👋" |
| Course cards | One per assigned course, showing: icon, name, progress bar, current theme, "Продовжити" button |
| Stats row | Streak counter, parts completed this month, time spent |
| Quick actions | "Пройти діагностику" if available |

**Card states:** Active (in progress), Completed (all done), Waiting (not yet started).

---

### Page 4: Course View (`/student/course/:id`)

**Purpose:** See all themes in a course with progress per theme. Handles lock/unlock states.

| Element | Detail |
|---|---|
| Back button | → Student Home |
| Course header | Icon, name, overall progress bar |
| Theme list | Each theme as an expandable section |
| Theme header | Status icon (✅/🔵/🔒), name, badge, parts count, mini progress bar |
| Part row | Visual status (done/current/locked/pending), name, subtitle, click → Learning Screen |
| Locked indicator | 🔒 with faded UI. Contains "🔓 Запросити розблокування" button if student wants to skip. |
| Unlock Request Dialog | Form to request teacher approval for skipping a part. |

---

### Page 5: Learning Screen (`/student/learn/:partId`)

**Purpose:** The main learning experience. This is the most important screen.

**Layout:** Two-panel on desktop (content left, code/practice right), stacked on mobile.

| Panel | Elements |
|---|---|
| **Top bar** | Back link, breadcrumbs, step info, theme toggle, and Help button. Also displays "👁 Інна переглядає..." if teacher is watching. |
| **Left: Content** | Step navigation (dots/tabs at top), explanation text with formatted code snippets (labeled: "Приклад для запуску", "Зламаний код — знайди помилку", "Ваш робочий простір"), images/diagrams, "Explain before continue" checkpoints |
| **Right: Practice** | Code editor area (syntax highlighted), Run button, Output panel, Error display (friendly translation + original), Submit button, Hint button (progressive reveal), Solution button (with "are you sure?" confirmation) |
| **Bottom bar** | Progress indicator (step N of M), Previous/Next step buttons, "Потрібна допомога" (help request) button |
| **Overlays** | Simulated `teacher-cursor` (shows teacher's mouse position and selections in real time). |

**Step types shown differently:**
- `explanation` — full-width content, no code panel
- `example` — content + runnable code panel
- `practice` — content + editable code panel with submit
- `checkpoint` — content + multiple-choice or short answer
- `skill-gate` — special card with "Перевірка навичок" header, 3-5 micro-tasks
- `repair` — series of tiny drills with instant feedback

**Skill Gate sub-flow:**
```
┌──────────────────────────────────┐
│  🔑 Перевірка: Змінні            │
│                                  │
│  Завдання 1 з 4                  │
│  ┌────────────────────────────┐  │
│  │ let age = 12              │  │
│  │ age = age + 1             │  │
│  │ Яке значення age?         │  │
│  └────────────────────────────┘  │
│                                  │
│  ○ 12   ○ 13   ○ 1   ○ 121     │
│                                  │
│  [ Відповісти ]                  │
│                                  │
│  ████░░░░ 1/4                    │
└──────────────────────────────────┘
```

---

### Page 6: Teacher Dashboard (`/teacher`)

**Purpose:** Teacher's home base — overview of all groups and activity.

| Element | Detail |
|---|---|
| Header | Logo, profile, language, notifications bell |
| Stats cards row | Total students, active today, help requests pending, lessons this week |
| Groups list | Each group as a card: name, student count, current course, last lesson date, "Почати урок" button |
| Pending approvals | Banner or section showing students waiting for approval |
| Quick actions | "Створити курс", "Почати урок", "Діагностика" |
| Recent activity | Last help requests, submissions, completions |

---

### Page 7: Group Management (`/teacher/group/:id`)

**Purpose:** Manage one group — students, progress, settings.

| Element | Detail |
|---|---|
| Group header | Name, course assigned, student count |
| Student table | Name, email, status (active/pending/paused), progress %, last active, actions (approve/remove) |
| Pending students section | Approve/reject buttons |
| Skill Heatmap | Grid: rows = concepts, columns = students, cells = colored (green/yellow/red) |
| Assign course dropdown | Change course for group |
| Group settings | Name edit, notes |

**Skill Heatmap example:**
```
              Masha  Petro  Olya  Dima
Variables     🟢     🟢     🟡    🟢
Functions     🟢     🟡     🔴    🟡
Objects       🟡     🔴     🔴    🟡
DOM           🟢     🟢     🟡    🟢
```

---

### Page 8: Course Builder (`/teacher/course/:id/edit`)

**Purpose:** Create and edit course content structure.

| Element | Detail |
|---|---|
| Course header | Name, language, status (draft/published) |
| Theme list | Draggable, each theme expandable |
| Add theme button | + at bottom of list |
| Theme editor | Name, description, "Згенерувати з AI" button |
| Part list (inside theme) | Draggable, shows concept tags, status |
| Part editor (slide-out panel) | Name, objective, new concept, required concepts, excluded concepts, concept load indicator |
| Step editor | Type selector, content editor (markdown), code editor, exercise config |
| Concept Load Indicator | Visual badge: "Навантаження: безпечно/високо/перевантажено" with color |
| AI Generate button | Per theme, per part, per step — generates draft |
| Publish toggle | Per part/theme, marks as student-visible |

**Concept Load display:**
```
┌─────────────────────────────────────┐
│ Навантаження концепцій              │
│ Нових: 1  Повторення: 3  Складних: 0│
│ [ ████████░░ ] Безпечно 🟢         │
└─────────────────────────────────────┘
```

---

### Page 9: AI Content Generator (`/teacher/ai-generate`)

**Purpose:** Generate lesson content with AI assistance.

| Element | Detail |
|---|---|
| Input section | Theme name, objective, student level, concept focus, teacher notes (free text), language |
| Generate button | "Згенерувати чернетку" |
| Preview section | Generated content shown as it would appear to student, split by parts/steps |
| Per-section controls | "Перегенерувати цю частину", "Редагувати", "Прийняти" |
| Teacher comment for regen | Text field: "Students spent too long on objects. Create simpler sequence." |
| Save to course button | Saves as draft in course builder |
| Comparison view | Side-by-side: AI draft vs. teacher edit |

---

### Page 10: Live Lesson Dashboard (`/teacher/lesson/:groupId`)

**Purpose:** Real-time view of all students during a live lesson. Answers "who needs me now and why?"

| Element | Detail |
|---|---|
| Lesson header | Group name, lesson timer, "Завершити урок" button |
| Student cards grid | One card per student, auto-sorted by need |
| Student card shows | Name, avatar, current part/step, time on step, attempt count, state badge, last error type, help request flag |
| State badges | Color-coded: 🟢 Active, 🟡 Slow, 🔴 Stuck, ⚪ Idle, 🔵 Done, ⚠️ Help requested |
| Help requests panel | Right sidebar or expandable — shows student name, context, code snapshot, teacher reply field |
| "Stop & Repair" button | Launches repair round for the whole group |
| Quick stats bar | Students active / stuck / idle / done, hardest step right now |
| Click student card | Expand to see their current code, submission history, error log |

**Student card layout:**
```
┌───────────────────────────┐
│ 👤 Masha        🔴 Stuck  │
│ Частина 3, Крок 2         │
│ ⏱ 12 хв  │ 4 спроби      │
│ Помилка: undefined name   │
│ [Допомогти]               │
└───────────────────────────┘
```

**Stop & Repair flow:**
```
┌──────────────────────────────────┐
│ ⚡ Ремонтний раунд               │
│                                  │
│ Слабка навичка: виклик функцій   │
│ Учні отримають 5 мікро-завдань   │
│ Ви бачите результати в реальному │
│ часі                             │
│                                  │
│ [Запустити]    [Скасувати]       │
└──────────────────────────────────┘
```

---

### Page 11: Lesson Summary (`/teacher/lesson/:id/summary`)

**Purpose:** Post-lesson report for teacher review and improvement.

| Element | Detail |
|---|---|
| Lesson meta | Group, date, duration, students present |
| Completion chart | Bar chart — parts/steps completed per student |
| Hardest steps | Ranked by failure count, time spent |
| Error pattern summary | "5 students: function not called", "3 students: object comma syntax" |
| Help requests log | Who asked, about what, teacher response |
| Student states timeline | How student states changed during lesson |
| Recommendations | AI-generated: "Consider adding repair practice for function calls before next lesson" |
| Action buttons | "Repeat step next lesson", "Edit content", "Add repair practice" |

---

### Page 12: Diagnostic Screen (`/student/diagnostic/:id`)

**Purpose:** 5-minute assessment at lesson start.

| Element | Detail |
|---|---|
| Header | "Діагностика — 5 хвилин", timer countdown |
| Task sequence | 5 quick tasks, one at a time |
| Task types | Predict value, identify line role, fix syntax, read property, choose output |
| Progress dots | ●●●○○ showing completion |
| Result screen | "Ви добре знаєте: змінні, DOM. Потрібна практика: виклик функцій" |
| No penalty framing | "Це не тест! Це допомагає вчителю дати вам правильні завдання" |

---

### Page 13: Competition Screen (`/competition/:id`)

**Purpose:** Live group challenge.

**Student view:**
| Element | Detail |
|---|---|
| Challenge header | Task name, timer, "submitted" counter |
| Code editor | Same as Learning Screen practice panel |
| Submit button | One attempt or unlimited (teacher configures) |
| Result | After timer: your score, your position |

**Teacher view (part of Live Lesson Dashboard):**
| Element | Detail |
|---|---|
| Leaderboard | Real-time: student, time, result, score |
| Progress column | Who submitted, who still working |
| End button | Stop competition early |

---

### Page 14: Profile & Settings (`/settings`)

**Purpose:** User profile, language, appearance.

| Element | Detail |
|---|---|
| Avatar | Upload/change |
| Display name | Editable |
| Email | Display only |
| Language toggle | 🇺🇦 Українська / Русский |
| Theme | Light and Dark mode, toggleable via `[data-theme="light"]`, code blocks remain dark. |
| Notifications | On/off for different types |

---

## Design Tokens (for HTML prototypes)

```css
/* Colors */
--bg-primary: #0a0e1a;
--bg-secondary: #0f172a;
--bg-card: rgba(30, 41, 59, 0.6);
--bg-card-hover: rgba(30, 41, 59, 0.8);
--accent-primary: #6366f1;
--accent-hover: #4f46e5;
--accent-glow: rgba(99, 102, 241, 0.3);
--success: #22c55e;
--warning: #f59e0b;
--error: #ef4444;
--text-primary: #f1f5f9;
--text-secondary: #94a3b8;
--text-muted: #64748b;
--border: rgba(255, 255, 255, 0.08);
--border-hover: rgba(255, 255, 255, 0.15);

/* Typography */
font-family: 'Inter', system-ui, sans-serif;

/* Spacing */
--radius-sm: 8px;
--radius-md: 12px;
--radius-lg: 16px;
--radius-xl: 20px;

/* Effects */
backdrop-filter: blur(12px);
transition: all 0.2s ease;
```

---

## HTML Prototypes To Create

Based on priority and impact, create these pages as static HTML+CSS:

| # | File | Page | Priority |
|---|---|---|---|
| 1 | `pages/login.html` | Login + Registration | High — first thing users see |
| 2 | `pages/student-home.html` | Student Home | High — student entry point |
| 3 | `pages/learning-screen.html` | Learning Screen + Skill Gate | Critical — the core experience |
| 4 | `pages/teacher-dashboard.html` | Teacher Dashboard | High — teacher entry point |
| 5 | `pages/live-lesson.html` | Live Lesson Dashboard | Critical — unique value prop |
| 6 | `pages/course-builder.html` | Course Builder | Medium — content authoring |
| 7 | `pages/styles.css` | Shared stylesheet | Required — design system |

All pages share `styles.css`. All text in Ukrainian. All pages mobile-responsive.
