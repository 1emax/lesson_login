# 🏗️ Architecture & System Design (Technology-Agnostic)

## Overview

This document describes the architecture of the teaching platform at a conceptual level — **what components exist, how they interact, what data flows where** — without tying to specific languages or libraries.

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTS                              │
│                                                             │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│   │  Teacher UI  │  │  Student UI  │  │  Admin Panel     │ │
│   │  (Browser)   │  │  (Browser)   │  │  (same app,      │ │
│   │              │  │              │  │   role-gated)     │ │
│   └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘ │
│          │                 │                    │           │
└──────────┼─────────────────┼────────────────────┼───────────┘
           │                 │                    │
           ▼                 ▼                    ▼
┌─────────────────────────────────────────────────────────────┐
│                      API GATEWAY                            │
│         (REST endpoints + WebSocket connections)            │
└─────────────────────────┬───────────────────────────────────┘
                          │
          ┌───────────────┼───────────────────┐
          ▼               ▼                   ▼
┌──────────────┐  ┌──────────────┐   ┌──────────────────────┐
│ Core API     │  │ Real-time    │   │ Code Execution       │
│ Service      │  │ Service      │   │ Service              │
│              │  │              │   │                      │
│ - Auth       │  │ - Student    │   │ - Sandboxed runners  │
│ - Courses    │  │   progress   │   │ - Python sandbox     │
│ - Users      │  │   events     │   │ - Web preview        │
│ - Progress   │  │ - Help       │   │   (HTML/CSS/JS)      │
│ - Groups     │  │   requests   │   │ - Test runner        │
│ - AI proxy   │  │ - Teacher    │   │                      │
│              │  │   dashboard  │   │                      │
│              │  │   updates    │   │                      │
└──────┬───────┘  └──────┬───────┘   └──────────┬───────────┘
       │                 │                      │
       ▼                 ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│                      DATA LAYER                             │
│                                                             │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│   │  Database    │  │  File/Blob   │  │  Cache            │ │
│   │  (relational)│  │  Storage     │  │  (in-memory)     │ │
│   │              │  │              │  │                   │ │
│   │ Users,       │  │ Generated    │  │ Sessions,        │ │
│   │ Courses,     │  │ images,      │  │ active student   │ │
│   │ Progress,    │  │ assets,      │  │ states,          │ │
│   │ Submissions  │  │ exports      │  │ AI response      │ │
│   │              │  │              │  │ cache             │ │
│   └──────────────┘  └──────────────┘  └──────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Core Services Breakdown

### 2.1 Core API Service

The main backend. Handles all CRUD operations and business logic.

**Modules:**

| Module | Responsibility |
|---|---|
| **Auth** | Registration (email+password, no verification), login, session management, role assignment (student/teacher/admin) |
| **Users** | User profiles, language preference (UA/RU), group membership |
| **Courses** | CRUD for programming languages, themes, parts, steps. Content versioning |
| **AI Proxy** | Interface to AI model for content generation. Sends structured prompts, receives structured responses. Handles regeneration requests |
| **Progress** | Track which student completed what, time spent, attempts, help requests |
| **Groups** | Manage groups of students, assign courses to groups, manage lesson sessions |
| **Verification** | Run test cases against student code submissions, compare outputs |

### 2.2 Real-time Service

Handles live communication during lessons via WebSocket:

**Events flowing Student → Teacher:**
- Student started a part
- Student submitted code (success/failure)
- Student clicked "I need help"
- Student has been idle for N minutes
- Student completed all parts
- Student requested an unlock for a future part
- Student code state and cursor coordinates (when teacher is watching)

**Events flowing Teacher → Student:**
- Teacher sent a hint/answer to help request
- Teacher activated competition mode
- Teacher pushed a code snippet
- Teacher granted unlock request
- Teacher's cursor coordinates and text selections (overlay on student screen)

### 2.3 Code Execution Service

**Critical: this must be isolated and secure.** Students will submit arbitrary code.

```
Student Code → Execution Request → Sandbox Container → Output
                                         │
                                    ┌────┤
                                    │    │
                              Time limit  Memory limit
                              (e.g. 10s)  (e.g. 128MB)
```

**Two modes:**

1. **Python execution**: Run Python code in an isolated sandbox. Capture stdout/stderr. Support simulated stdin (for `input()`). Return output + exit code.

2. **Web preview**: For HTML/CSS/JS — no server execution needed. The frontend can render this in an isolated iframe. JS console output captured.

**Security considerations:**
- No network access from sandbox
- No file system access beyond working directory
- Process killed after timeout
- Resource limits enforced
- Queue system to prevent overload (many students submitting at once)

---

## 3. Data Model (Conceptual)

### Entity Relationships

```
User (teacher/student/admin)
 │
 ├── belongs to → Group (many-to-many)
 │
 └── has → Progress (per Part, tracks locked/unlocked state)
      │
      └── has → Submissions (code attempts)

ProgrammingLanguage (Python, Web)
 │
 └── has → Theme (ordered)
      │
      └── has → Part (ordered)
           │
           ├── has → Steps (explain/show/try/practice/checkpoint)
           │
           └── has → TestCases (for practice verification)

Group
 │
 ├── has → Users (students)
 ├── has → Teacher (user)
 ├── assigned → ProgrammingLanguage
 └── has → HomeworkTasks (generated post-lesson)

HelpRequest & UnlockRequest
 │
 ├── from → User (student)
 ├── on → Part/Step
 └── has → Response (teacher approval/hint)

AIPromptVersion
 │
 └── has → GenerationLog (tracks every AI usage and quality score)
```

### Key Entities Detail

**User**
- id, email, password_hash, display_name, role (student/teacher/admin)
- language_preference (uk/ru)
- created_at

**ProgrammingLanguage**
- id, name, slug, description, icon
- status (draft/published)

**Theme**
- id, programming_language_id, title, description, order_index
- status (draft/published)
- teacher_notes (what teacher wants covered — input for AI)

**Part**
- id, theme_id, title, order_index
- status (draft/in_review/published)

**Step**
- id, part_id, type (explain/show/try/practice/checkpoint), order_index
- content (structured JSON: text, code blocks, images, task description)
- test_cases (for practice steps: input/expected_output pairs)
- hints (array of progressive hints)
- solution_code (hidden, shown after N failures)
- metadata (estimated_time, difficulty_level)

**StudentProgress**
- id, user_id, part_id
- status (locked/not_started/in_progress/completed/pending_unlock and maybe `needs_review`)
- started_at, completed_at
- attempts_count, hints_used, solution_viewed
- time_spent_seconds

**Submission**
- id, user_id, step_id
- code, output, is_correct
- error_message
- submitted_at

**Group**
- id, name, teacher_id
- programming_language_id
- created_at

**HelpRequest & UnlockRequest**
- id, student_id, step_id/part_id, group_id
- student_code, student_message (reason for unlock/help)
- type (help / unlock)
- status (pending/answered/dismissed/approved/rejected)
- response_text, response_type (teacher/ai)
- created_at, responded_at

**AIPromptVersion**
- id, template_id (e.g., P-01), version_num, content
- active (boolean)

**AIGenerationLog**
- id, prompt_version_id, model
- input_data, output_result, quality_score

---

## 4. User Flows

### 4.1 Teacher: Create Course Content

```
1. Teacher opens "Course Builder"
2. Selects programming language (or creates new one)
3. Adds a Theme → writes brief notes on topics to cover
4. Clicks "Generate with AI" →
   - System sends structured prompt to AI with teacher's notes
   - AI returns proposed theme breakdown (parts list with descriptions)
   - Teacher sees preview, can edit titles/descriptions
   - Teacher can regenerate with additional comments
5. Teacher approves theme structure
6. For each Part, clicks "Generate content" →
   - AI generates: explanation text, code examples, practice tasks, test cases, hints
   - Teacher sees rich preview
   - Teacher can edit any piece manually
   - Teacher can regenerate specific sections (just the practice, just the explanation)
7. Teacher marks Part as "ready"
8. When all Parts ready → Theme is published
```

### 4.2 Student: Learning Flow

```
1. Student logs in → sees their assigned course
2. Opens course → sees list of Themes with progress indicators
3. Opens next available Theme → sees Parts list
4. Opens next Part → walks through Steps:
   a. Reads explanation
   b. Studies example
   c. Does guided mini-task (with hints available)
   d. Does independent practice (code editor + run)
      - If correct → celebration, moves on
      - If error → friendly error message, hint offered
      - If stuck → clicks "I need help" (teacher notified)
      - After 3 failures → can view solution
   e. Passes checkpoint question
5. Part completed → next Part unlocked
6. All Parts done → Theme completed, next Theme available
```

### 4.3 Teacher: During a Lesson

```
1. Teacher opens Dashboard → selects Group
2. Sees real-time status of all students (active, stuck, idle)
3. When a student requests help or unlocks:
   - Teacher receives notification in the dashboard
   - Teacher can grant unlock or reply to help
   - Teacher sees (when student need help) the student's code and what they're stuck on
   - Teacher types a hint OR clicks "AI hint" for auto-generated response
   - Student receives hint in real-time
4. **Live Intervention (Watch Student)**:
   - Teacher clicks "👁 Watch" on a struggling student
   - Teacher sees a reconstructed mirror of the student's code and screen via WebSockets
   - Teacher moves their mouse and selects text → Student sees an orange "Teacher cursor" and highlight overlay in real-time.
5. Teacher can activate "Competition" for a specific task:
   - All students receive the same task
   - Leaderboard shows progress in real-time
6. Lesson ends → teacher sees summary of what was covered, who needs extra attention → Teacher generates (if want) Group & Individual Homework using AI analytics summary.
```

---

## 5. API Design Principles

### Structure
- RESTful for CRUD operations (courses, users, groups, progress)
- WebSocket for real-time (student activity, help requests, competition events)
- Separate AI endpoint that proxies to the AI model with structured prompts

### Auth Pattern
- Simple JWT-based authentication
- Token issued on login, stored in client
- Role-based access: student sees only their data, teacher sees their groups, admin sees everything
- No complex OAuth needed — it's email + password only

### Localization Approach
- All user-facing text comes from a translations dictionary (key → UA/RU values)
- Course content is stored in a single language (the one teacher generates it in)
- UI chrome (buttons, labels, navigation) is bilingual
- Language preference stored per user, switchable anytime

---

## 6. Security Considerations

1. **Code Execution Sandboxing** — this is the #1 security concern. Student code runs in isolated environments with no network/FS access
2. **Input Sanitization** — all user inputs (especially code displayed to teacher) must be sanitized to prevent XSS
3. **Rate Limiting** — on code execution (prevent DoS), on AI calls (prevent API abuse), on auth (prevent brute force)
4. **Data Privacy** — students are minors. Minimal data collection. No tracking beyond educational progress. Consider GDPR implications even for Ukrainian platform
5. **AI Safety** — AI-generated content must be reviewed by teacher before students see it. No direct AI-to-student content without teacher approval

---

## 7. Deployment Considerations

### Simple First

Since you're not building for millions of users:

```
Single Server Setup:
├── API service
├── WebSocket service
├── Sandboxed code execution (isolated processes/containers)
├── Database
├── File storage (local or cloud bucket)
└── Reverse proxy
```

This is enough for tens of concurrent students. Can scale later if needed.

### What needs to scale first (if ever):
1. Code execution — if many students submit simultaneously during competition
2. AI calls — these are external API calls, limited by API quotas
3. WebSocket connections — one per active student, manageable with a single server

---

## 8. Key Architecture Decisions Summary

| Decision | Choice | Rationale |
|---|---|---|
| Monolith vs Microservices | **Monolith with clear modules** | Simple to deploy, debug, maintain. One person team. Can extract services later if needed |
| Real-time approach | **WebSocket** | Teacher dashboard needs live updates. Help system needs instant notifications |
| Code execution | **Server-side sandboxed** | Python can't run in browser safely. Web code can use iframe sandboxing on client |
| AI integration | **Server-side proxy** | Keep API keys safe, add caching, control costs, structured prompts |
| Database | **Single relational DB** | Data is structured, relationships are clear. No need for NoSQL complexity |
| Auth | **Simple JWT + email/password** | Minimum viable for teen students. No social login complexity |
| Localization | **Translation keys in code** | Only 2 languages needed. Simple key-value approach is sufficient |
| Content storage | **Structured JSON in DB** | Course content (steps) is semi-structured. JSON column in relational DB is clean |

---

## 9. What to NOT Over-Engineer

Things that should stay simple:

1. **No microservices** — one deployable unit is fine for your scale
2. **No complex CI/CD** — simple deploy script is enough initially
3. **No user roles beyond 3** — student, teacher, admin. That's it
4. **No payment system** — you manage billing outside the platform
5. **No complex permissions** — teacher sees their groups, student sees their data, admin sees all
6. **No email service** — no verification emails, no notifications by email (push/in-app only)
7. **No mobile app** — responsive web is enough
8. **No offline-first** — nice-to-have, but adds major complexity. Start with online-only
