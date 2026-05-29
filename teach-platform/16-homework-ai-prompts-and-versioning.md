# 16 — Homework, AI Prompts Architecture & Prompt Versioning

## Homework System

### Two Types of Homework

**1. Group Homework (after lesson)**
After each lesson, AI generates homework based on:
- What was covered in the lesson
- Group performance during lesson (from live dashboard data)
- Common errors observed
- Hardest steps by attempt count

Group homework follows the 3-Layer pattern:
- Layer A: 1-2 recognition tasks (safe start)
- Layer B: 1-2 small edit tasks (practice)
- Layer C: 1 build-from-memory task (test understanding)
- 1 "explain in your own words" task (anti-copying)

Estimated time: 15-20 minutes. Homework should be doable without teacher.

**2. Individual Repair Homework (per student)**
For students who struggled during lesson, AI generates extra tasks targeting their specific weak concept. This is separate from group homework.

Data sources:
- Skill Gate failures during lesson
- Steps where student was stuck > 10 minutes
- Error patterns from student's submissions
- Teacher's "needs repair" tags

Individual homework:
- 3-5 micro-tasks for the specific weak concept
- Difficulty slightly easier than lesson (builds confidence, not frustration)
- Framed as "Додаткова практика для впевненості" (not punishment)
- Estimated time: 5-10 minutes

### Homework Flow

```
Lesson ends
  → AI generates group homework draft (using lesson summary data + prompt)
  → AI generates individual repair homework for flagged students
  → Teacher reviews in Homework Builder UI
  → Teacher can edit, regenerate parts, approve
  → Homework published → students see it on their home page
  → Students complete homework
  → Results visible in teacher dashboard
  → Next lesson diagnostic can reference homework performance
```

### Homework Status Tracking

Student sees:
- List of active homework assignments
- Deadline (set by teacher)
- Progress (tasks done / total)
- Each task: done / not started / attempted

Teacher sees:
- Group completion rate
- Per-student: completed, partially done, not started
- Per-task: success rate, common errors
- Individual homework: was weak concept repaired?
- Comparison: homework performance vs. lesson performance (did practice help?)

---

## Where AI Prompts Are Used

Every place the platform calls AI needs a specific prompt. Here is the full catalog:

### Content Generation Prompts

| ID | Name | Where Used | Input | Output |
|---|---|---|---|---|
| P-01 | Theme Plan | Course Builder → "Generate theme" | Course, theme name, level, teacher notes | Theme structure: parts list with objectives |
| P-02 | Part Content | Course Builder → "Generate part" | Theme, part objective, concepts, level | Full part: explanation + examples + tasks |
| P-03 | Step Content | Step editor → "Generate step" | Part context, step type, concept | Single step content |
| P-04 | Exercise | Step editor → "Generate exercise" | Concept, difficulty, type (code/choice/fill) | Exercise with expected answer and hints |
| P-05 | Skill Gate | Part editor → "Generate skill gate" | Required concepts for next step | 3-5 micro-check tasks |
| P-06 | Repair Drill | Skill Gate failure → auto-generate | Weak concept, student level | 5 targeted micro-tasks |

### Homework Prompts

| ID | Name | Where Used | Input | Output |
|---|---|---|---|---|
| P-07 | Group Homework | Post-lesson → Homework Builder | Lesson summary, concepts, performance, errors | Group homework: 5-6 tasks |
| P-08 | Individual Repair HW | Post-lesson → per student | Student's weak concepts, error history | 3-5 targeted tasks per student |
| P-09 | Homework Review | Teacher reviews submitted HW | Student's answers, expected answers | Feedback per task |

### Live Lesson Prompts

| ID | Name | Where Used | Input | Output |
|---|---|---|---|---|
| P-10 | Error Explanation | Student's code panel | Native error message, code context | Friendly Ukrainian explanation + fix suggestion |
| P-11 | Hint Generation | Progressive hint system | Exercise, student's current code, attempt # | Next-level hint (graduated: vague → specific) |
| P-12 | Teacher Quick Reply | Help request panel | Student's code, error, step context | Suggested teacher reply (teacher edits before sending) |

### Post-Lesson Prompts

| ID | Name | Where Used | Input | Output |
|---|---|---|---|---|
| P-13 | Lesson Summary | After lesson ends | All session data: progress, errors, times | Structured summary with recommendations |
| P-14 | Content Improvement | Summary → "Improve content" | Hardest steps, error patterns, student feedback | Suggested content changes |
| P-15 | Diagnostic Generation | Before next lesson | Weak concepts from previous lesson | 5-task diagnostic assessment |

### Competition Prompts

| ID | Name | Where Used | Input | Output |
|---|---|---|---|---|
| P-16 | Competition Task | Competition creation | Concept, difficulty, time limit | Timed challenge task |

---

## Prompt Versioning System

### Why Versioning

Teacher will want to:
1. Edit prompts to improve quality (iterate on wording)
2. Try different models (Gemini Flash vs. other)
3. Compare results: "Did prompt v2 give better lessons than v1?"
4. Roll back if new version is worse
5. Track which content was generated by which prompt+model combination

### Prompt Version Data Model

```
PromptTemplate:
  id: uuid
  code: string (P-01, P-02, etc.)
  name: string
  category: content | homework | lesson | competition
  current_version_id: uuid
  created_at: datetime

PromptVersion:
  id: uuid
  prompt_template_id: uuid
  version_number: integer (auto-increment per template)
  text: string (the actual prompt text with {placeholders})
  model: string (gemini-2.0-flash, gemini-2.5-flash, etc.)
  model_config: json (temperature, max_tokens, etc.)
  notes: string (teacher's notes about this version)
  created_at: datetime
  created_by: user_id
  is_active: boolean

GenerationLog:
  id: uuid
  prompt_version_id: uuid
  input_data: json (what was passed to the prompt)
  output_data: json (what AI returned)
  target_type: string (part | step | exercise | homework | etc.)
  target_id: uuid (which content was generated)
  created_at: datetime
  generation_time_ms: integer
  tokens_used: integer
  teacher_approved: boolean
  teacher_edited: boolean
```

### How Versioning Works in UI

1. **Prompt Editor** (teacher settings)
   - List of all prompt templates
   - Click template → see version history
   - Edit current version → saves as new version
   - Can switch active version per template
   - Can set different model per prompt

2. **Content generation**
   - When AI generates anything, system logs:
     - Which prompt version was used
     - Which model
     - The exact input and output
     - Whether teacher approved/edited the result

3. **On generated content**
   - Each part/step/exercise stores `generation_log_id`
   - Teacher can see: "This part was generated by Prompt P-02 v3 + Gemini 2.0 Flash"
   - Badge on content: "AI v3" with tooltip showing details

---

## Prompt/Model Performance Analytics

### What to Measure

For each generated content piece (part, exercise, homework):
- **Student success rate**: % of students who passed on first attempt
- **Average attempts**: how many tries needed
- **Average time**: time spent on this content
- **Help request rate**: how many students asked for help
- **Skill Gate pass rate**: for gates generated by this prompt version
- **Error pattern distribution**: what types of errors students made
- **Homework completion rate**: for AI-generated homework
- **Post-homework improvement**: did weak students improve after homework?

### Analytics Views

**1. Prompt Version Comparison Chart**
```
Prompt P-02 "Part Content Generation"

Version  | Model          | Parts | Avg Pass Rate | Avg Attempts | Avg Time
v1       | Flash 2.0      | 12    | 68%           | 3.2          | 11 min
v2       | Flash 2.0      | 8     | 74%           | 2.7          | 9 min
v3       | Flash 2.5      | 5     | 81%           | 2.1          | 7 min
v3       | Pro 2.5        | 3     | 79%           | 2.3          | 8 min

→ v3 with Flash 2.5 seems best so far
```

**2. Group Progress Over Time (split by prompt version)**
Line chart:
- X axis: lessons (week 1, week 2, ...)
- Y axis: average group pass rate
- Lines: colored by prompt version used
- Annotation markers where prompt version changed

Shows: "After switching to prompt v3 in week 4, group A's pass rate went from 68% to 81%"

**3. Cross-Group Comparison**
If same concept is taught to Group A (prompt v1) and Group B (prompt v2):
- Side-by-side bar charts
- Same concept, different generation approach
- Shows which prompt/model combo works better

**4. Content Quality Score**
Each generated content piece gets an auto-calculated quality score:
```
Quality Score = weighted average of:
  - Pass rate (weight 0.3)
  - Low attempt count (weight 0.2)
  - Reasonable time (weight 0.2)
  - Low help request rate (weight 0.2)
  - No teacher edits needed (weight 0.1)
```

Score shown as badge on content: ⭐ 87/100

**5. Model Cost vs Quality**
If using different models with different costs:
- Scatter plot: X = cost per generation, Y = quality score
- Find the sweet spot

### Dashboard Location

- **Teacher Settings → AI & Prompts** — prompt editor, version history
- **Teacher Dashboard → Reports → AI Analytics** — charts and comparisons
- **Course Builder → per-part** — small badge showing prompt version + quality
- **Lesson Summary** — recommendation: "Consider regenerating Part 3 with prompt v3 (current v1 has 52% pass rate)"

---

## Homework Page Design

### Student View: Homework List (on Student Home)

New section on student-home.html:
```
📝 Домашнє завдання

┌─────────────────────────────────────────────────┐
│ 📋 Група: Python — Об'єкти                      │
│ Дедлайн: завтра, 18:00                          │
│ Прогрес: ████░░ 3/5 завдань                     │
│ [Продовжити →]                                  │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ 🔧 Індивідуальна практика: Виклик функцій       │
│ Рекомендовано після уроку 28.05                  │
│ Прогрес: ░░░░░░ 0/3 завдань                     │
│ ⏱ ~5 хвилин                                    │
│ [Почати →]                                      │
└─────────────────────────────────────────────────┘
```

### Student View: Homework Tasks

Similar to learning screen but simpler — no two-panel, just sequential tasks:
```
📝 Домашнє завдання: Об'єкти

Завдання 2 з 5
━━━━━━━━━━━━━━━━━━━━

Що виведе цей код?

const user = { name: "Маша", age: 14 };
console.log(user.age);

○ "Маша"   ○ 14   ○ age   ○ user

[Відповісти]

━━━━━━━━━━━━━━━━━━━━
Завдання 3 з 5: Зміни вік на 15

[code editor]

[Запустити] [Відправити]
```

### Teacher View: Homework Builder

After lesson, teacher sees homework builder:
```
📝 Генерація домашнього завдання

Урок: Python — Група А — 28.05.2025
Тема: Об'єкти (Частини 1-3)

Дані уроку:
  Пройшли: створення об'єкта, читання полів, зміна полів
  Не дійшли: методи, масив об'єктів
  Проблеми: 3 учні — кома в об'єкті, 2 учні — undefined

[🤖 Згенерувати домашнє завдання]

─── Групове завдання (для всіх) ───────────

Prompt: P-07 v2 (Gemini 2.5 Flash)
[Змінити prompt/модель ▾]

[Generated tasks appear here, editable]

Task 1: Передбач значення           [✏️ Редагувати] [🔄 Перегенерувати]
Task 2: Зміни поле об'єкта          [✏️ Редагувати] [🔄 Перегенерувати]
Task 3: Створи об'єкт з пам'яті     [✏️ Редагувати] [🔄 Перегенерувати]
Task 4: Знайди помилку              [✏️ Редагувати] [🔄 Перегенерувати]
Task 5: Поясни своїми словами       [✏️ Редагувати] [🔄 Перегенерувати]

Дедлайн: [date picker]

─── Індивідуальне (для учнів з проблемами) ──

Петро — Слабко: синтаксис об'єкта
  [🤖 Згенерувати] або [Пропустити]

Оля — Слабко: виклик функцій
  [🤖 Згенерувати] або [Пропустити]

Олег — Слабко: undefined variable
  [🤖 Згенерувати] або [Пропустити]

──────────────────────────────────

[Опублікувати все] [Зберегти чернетку]
```

### Teacher View: Homework Results

After students complete homework:
```
📊 Результати домашнього: Об'єкти — 28.05

Загальне виконання: 6/8 учнів (75%)

Учень     | Групове  | Індивід. | Всього | Час
Маша      | 5/5 ✅   |    —     | 100%   | 12 хв
Настя     | 5/5 ✅   |    —     | 100%   | 15 хв
Сашко     | 4/5      |    —     | 80%    | 18 хв
Діма      | 3/5      |    —     | 60%    | 22 хв
Аня       | 5/5 ✅   |    —     | 100%   | 10 хв
Петро     | 3/5      | 2/3     | 56%    | 25 хв
Оля       | 2/5      | 1/3     | 33%    | 30 хв
Олег      | не здав  | не здав | 0%     |  —

Складне завдання: #3 "Створи об'єкт з пам'яті" — 50% помилок
Типова помилка: пропущена кома (4 учні)

Порівняння з уроком:
  Петро: урок 40% → ДЗ 56% (↑ покращення)
  Оля: урок 30% → ДЗ 33% (→ без змін, потребує більше)
```

---

## Prompt/Model Analytics Placement

### New Pages Needed

1. **AI Settings** (`/teacher/settings/ai`) — prompt editor with versioning
2. **AI Analytics** (`/teacher/analytics/ai`) — charts comparing prompt versions
3. **Homework Builder** (`/teacher/homework/create`) — post-lesson homework generation
4. **Homework Results** (`/teacher/homework/:id/results`) — completion and performance data

### Existing Pages — Additions

- **Teacher Dashboard**: add homework section (pending reviews, completion stats)
- **Student Home**: add homework section (active assignments)
- **Lesson Summary**: add "Generate Homework" button, show prompt version used
- **Course Builder**: show AI quality badge per part, link to prompt version
- **Live Lesson**: after lesson ends, offer homework generation

---

## What Charts/Graphics Are Needed

### For Prompt/Model Comparison

1. **Line chart**: Group average pass rate over lessons, colored by prompt version
2. **Bar chart**: Side-by-side comparison of prompt versions on same concept
3. **Scatter plot**: Quality score vs. generation cost per model
4. **Table**: Prompt version performance summary (pass rate, attempts, time, help requests)

### For Homework Analytics

5. **Bar chart**: Per-student homework completion rate
6. **Trend line**: Student improvement (lesson performance → homework → next lesson)
7. **Heatmap**: Concept mastery before and after homework

### For General Teaching

8. **Line chart**: Group progress over time (already in teacher dashboard concept)
9. **Radar chart**: Student concept profile (per skill area)
10. **Stacked bar**: Task completion by difficulty layer (A/B/C)

---

## Self-Check: Coverage of All Discussed Topics

### From Brainstorm Docs (01-14)

| Topic | Covered in Pages? | Covered in Schema? | Notes |
|---|---|---|---|
| Skill Gates | ✅ learning-screen | ✅ page 5 | Animated gradient border, micro-tasks |
| Difficulty Ladder | ✅ implied in tasks | ✅ AGENTS.md | 8 levels defined |
| 3-Layer Tasks | ✅ learning-screen | ✅ schema | Recognition/Edit/Build |
| Student States | ✅ live-lesson | ✅ page 10 | 6 states with color codes |
| Concept Load | ✅ schema page 8 | ✅ | Visual indicator |
| Project Spine | ✅ course view | ✅ page 4 | Milestones with micro-skills |
| Repair Practice | ✅ learning-screen | ✅ | After Skill Gate failure |
| Anti-cheating | ✅ checkpoints | ✅ | "Explain before continue" |
| PWA/Offline | ❌ not in pages | ✅ doc 10 | V2 feature, not in UI yet |
| AI Content Auth | ✅ teacher dashboard | ✅ schema page 9 | Generate + approve flow |
| Live Dashboard | ✅ live-lesson | ✅ page 10 | "Who needs me now" |
| Help Loop | ✅ both screens | ✅ pages 5,10 | Student request → teacher reply |
| Error Dictionary | ✅ learning-screen | ✅ | Friendly error translations |
| Variable Problem | ✅ skill gate example | ✅ docs 12-14 | "let age = 12; age = age+1" |
| Competition | ❌ no page yet | ✅ schema page 13 | V2 feature |
| Lesson Summary | ❌ no page yet | ✅ schema page 11 | Can add later |
| Diagnostic | ✅ student home CTA | ✅ schema page 12 | 5-min assessment |
| Stop & Repair | ✅ live-lesson dialog | ✅ page 10 | Group repair round |
| Homework | 🆕 adding now | 🆕 adding now | Group + individual |
| AI Prompts | 🆕 adding now | 🆕 adding now | Full catalog |
| Prompt Versioning | 🆕 adding now | 🆕 adding now | A/B comparison |
| Analytics Charts | 🆕 adding now | 🆕 adding now | Performance tracking |

### Missing from Current Pages (for future)

- Competition page (schema page 13) — V2 feature
- Lesson Summary page (schema page 11) — important, add next
- Course View / Theme List — student navigation between themes
- Course Builder detailed view — step-by-step content editing
- Diagnostic screen — 5-min assessment (have CTA but not the screen)
- Profile & Settings — basic, can add later
- AI Settings/Prompts editor — new from this doc
- AI Analytics dashboard — new from this doc
