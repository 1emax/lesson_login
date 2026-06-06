# Design vs Functionality Gap Analysis

Cross-referencing `pages/*.html` designs against the [verified functionality graph](file:///Users/inna/.gemini/antigravity-cli/brain/61fa0fcf-46bb-49af-a285-6e862462b72f/functionality-graph.md) and [AGENTS.md](file:///Users/inna/Downloads/Projects/less_js/web_2105/lesson_login/teach-platform/AGENTS.md).

---

## A. Critical Design/Implementation Gaps

These are features where live code, product need, and `pages/` design coverage are still meaningfully out of sync.

| # | Gap | Criticality | Why It Matters |
|---|---------------|-------------|----------------|
| 1 | **Teacher Course Editor implementation parity** (`/teacher/courses/:courseId/edit`) | 🔴 CRITICAL | `pages/course-editor.html` now exists as the design target, but the Vue editor is still simpler and lacks inline AI action bars, delete/duplicate/reorder, and richer assertion editing. |
| 2 | **Student Homework Submission view** | 🟡 IMPORTANT | `homework.html` only shows the **teacher** side (generation/review). No design for what **students** see when doing homework. Currently inline modal in `StudentHomeView`. |
| 3 | **Teacher Users/Groups page** (`/teacher/users`) | 🟡 IMPORTANT | `TeacherUsersView.vue` (18KB) has no design. Handles: approve pending students, list active students, manage groups, assign courses. Built blind. |
| 4 | **Pending Approval screen** (`/pending`) | 🟢 LOW | Simple waiting screen. `PendingApprovalView.vue` (3.8KB) works fine without detailed design — it's just a "please wait" message. |
| 5 | **Lesson Summary** (post-lesson) | 🟡 IMPORTANT | `GET /lessons/:sessionId/summary` returns rich data (stats, struggling students, error patterns, recommendations). No design for showing this after a lesson ends. `LiveLessonView` has a summary modal but no design reference. |

> [!IMPORTANT]
> The AI Content Generator no longer belongs in "no design": `pages/ai-generator-v2-split.html` exists and the live app has a verified first-slice route/API foundation. The remaining critical AI work is implementation depth: real P-01/P-02/P-03 generation, review/acceptance, and saving generated drafts.

---

## B. Designs That Show Features NOT YET Implemented

These are features **designed in pages/ but not working in code**.

### B1. homework.html — Individual Homework (❌ Not Implemented)

The design shows a full **"🔧 Індивідуальне завдання"** section with:
- Per-student cards showing struggling concept, error details, skill gate progress
- "🤖 Згенерувати" button per student for individual repair tasks
- "Пропустити" option

**Code status:** No individual homework generation exists. The `POST /prompts/generate-homework` endpoint only generates group homework. No per-student repair homework workflow.

### B2. homework.html — Prompt Version Selector (⚠️ Partial)

The design shows:
- Prompt template selector (P-07, version dropdown)
- "Редагувати prompt →" link
- Generation info panel: prompt version, model, token count, quality comparison (v1→68%, v2→79%)

**Code status:** AI service uses hardcoded prompts, not DB templates. No version selection UI. No quality score tracking. No token counting.

### B3. homework.html — Publish Bar (❌ Not Implemented)

Design shows fixed bottom bar with:
- "Зберегти чернетку" button
- "📤 Опублікувати" button
- Summary: "5 групових завдань + 3 індивідуальних • Дедлайн: 30.05, 18:00"

**Code status:** No `PATCH /homework/:id` endpoint exists. Homework cannot be published after creation. No draft→published workflow.

### B4. learning-screen.html — Skill Gate Section (⚠️ Partial)

The design shows a full **"🔑 Перевірка навичок"** section with:
- Prerequisite check before next step
- Question with radio options
- Progress indicator (1/4)
- "Відповісти" button

**Code status:** `SkillGateCard.vue` component exists but is orphaned (not imported by any view). No backend skill gate logic. Step type `SKILL_GATE` exists in enum but no special handling.

### B5. learning-screen.html — Teacher Watching Overlay (⚠️ Partial)

Design shows:
- "👀 Вчитель спостерігає" banner at top
- Animated teacher cursor with name label

**Code status:** `TeacherCursor.vue` component exists and is imported by `LearningView`. Socket events for cursor exist. But workspace reconstruction on the `WatchStudentView` side is mostly placeholder.

### B6. teacher-dashboard.html — "🤖 AI Генерація" Quick Action (✅ Implemented foundation)

Dashboard design has a quick action button for "AI Генерація" in the grid.

**Code status:** Implemented as a route foundation. The dashboard quick action now routes to `/teacher/ai-generator`; the topbar also includes `AI генерація`; scoped routes such as `/teacher/courses/c_python/generate` work. The page can create default 3 variants, switch old variants, and append one regenerated variant. The full P-01/P-02 review-and-save workflow is still not implemented.

### B7. teacher-dashboard.html — Skill Heatmap (⚠️ Partial)

Design shows a proper skills × students heatmap (Змінні, Функції, Об'єкти, DOM, Цикли × students). **Code:** `SkillHeatmap.vue` component exists but is orphaned — uses mock data from `app.ts`, not real API data. Dashboard API returns some heatmap data, but the component isn't wired to real views.

### B8. student-home.html — Diagnostics CTA (❌ Not Implemented)

Design shows:
- "🧪 Доступна діагностика" card with pulsing glow
- "Пройти (5 хв)" button

**Code status:** `POST /prompts/diagnose` exists but for teacher-side error explanations. No student-facing diagnostic test workflow. No diagnostic test UI.

### B9. student-home.html — Achievements Section (❌ Not Implemented)

Design shows achievement badges (🏅 Перший об'єкт, 💪 Ніколи не здаюсь, etc.). **No achievements system in code** — no model, no endpoint, no tracking.

### B10. student-home.html — Stats (⚠️ Partial)

Design shows 4 stat cards: streak (🔥), completed parts (⭐), hours this week (⏱), overall progress (📈). **Code:** `GET /students/my-progress` returns some stats (streak, completed parts) but hours-this-week is not tracked.

---

## C. Designs With Good Code Match

These are well-aligned:

| Design File | Matches Code? | Notes |
|-------------|--------------|-------|
| [login.html](file:///Users/inna/Downloads/Projects/less_js/web_2105/lesson_login/teach-platform/pages/login.html) | ✅ Good | Login, Register, Success (pending) views all implemented. Password strength, lang/theme toggles work. |
| [course-view.html](file:///Users/inna/Downloads/Projects/less_js/web_2105/lesson_login/teach-platform/pages/course-view.html) | ✅ Good | Part states (completed ✅, current 📝, locked 🔒, pending ⏳), unlock request dialog, progress bars — all implemented. |
| [learning-screen.html](file:///Users/inna/Downloads/Projects/less_js/web_2105/lesson_login/teach-platform/pages/learning-screen.html) core | ✅ Good | Split layout, step navigation, explanation/example/practice/checkpoint types, code editor, run/submit, output panel, hints, help dialog, bottom bar — all implemented. |
| [teacher-dashboard.html](file:///Users/inna/Downloads/Projects/less_js/web_2105/lesson_login/teach-platform/pages/teacher-dashboard.html) core | ✅ Good | Stats cards, groups with alerts, quick actions grid, activity feed, notification dropdown — implemented. |

---

## D. Design Changes Needed

### D1. homework.html needs NO changes — code needs to catch up

The design is **excellent and forward-looking**. It correctly shows:
- Group homework with Layer A/B/C task types
- Individual repair homework per student
- Prompt version selector and generation info
- Draft → Publish workflow with fixed bottom bar
- Lesson context panel with struggling students

**The code simply hasn't implemented what the design shows.** The design should be kept as-is. The code needs:
1. `PATCH /homework/:id` for publish
2. Individual homework generation endpoint
3. Prompt template wiring
4. Generation info tracking

### D2. teacher-dashboard.html needs minor addition

Add a nav link for **"Домашнє завдання"** in the topbar (currently only: Головна, Курси, Учні). The homework page exists at `/teacher/homework` but isn't linked from the dashboard design.

### D3. student-home.html — homework section missing from design

The design doesn't show homework at all on the student home page. But `StudentHomeView` currently shows active homework with submission. Either:
- Add homework section to the design, OR
- Decide homework lives at a separate student route

---

## Priority Summary

```mermaid
graph TD
    A["🔴 #1: P-01/P-02 AI Generator Implementation"] --> B["🔴 #2: Course Editor Design Parity"]
    B --> C["🟡 #3: Homework Publish Endpoint"]
    C --> D["🟡 #4: Student Homework Design"]
    D --> E["🟡 #5: Users/Groups Design"]
    E --> F["🟡 #6: Skill Gate Wiring"]
    F --> G["🟡 #7: Lesson Summary Design"]
    G --> H["🟢 #8: Individual Homework Gen"]
    H --> I["🟢 #9: Diagnostics Student Flow"]
    I --> J["🟢 #10: Achievements System"]
```

> [!CAUTION]
> The **AI Content Generator** is no longer missing as a route/design foundation, but it is still the most important unfinished implementation. Next work should turn the variant shell into the real workflow from `idea.txt`: teacher scope input → P-01 theme generation → review/edit/regenerate → save draft → P-02/P-03 content generation.
