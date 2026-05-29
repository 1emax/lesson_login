# AGENTS.md — TeachPlatform

## Project Overview

Teaching/learning platform for a teenager coding school. One teacher (initially) manages groups and individual students learning Python and Web (front-end) development. The platform replaces a bad existing one with better practice, progress tracking, adaptive difficulty, live lesson management, and AI-assisted content creation.

**Primary user:** Inna (teacher/admin)
**Students:** teenagers 12-17, learning coding online in groups or individually
**Languages:** Ukrainian (default), Russian (switchable per user)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | NestJS (TypeScript) |
| Frontend | Vue 3 (Composition API, TypeScript) |
| AI Model | Gemini 3.5 Flash with structured output |
| Database | PostgreSQL (recommended) |
| Auth | JWT-based, no email verification |
| Code Sandbox | Python sandbox on backend for student code execution |
| Deployment | PWA-capable (offline reading tier) |

---

## Core Domain Concepts

Agents working on this codebase must understand these domain concepts:

### Skill Gate
Before a project step, the platform checks prerequisite micro-skills with 3-5 tiny tasks. If student fails → sends to **Repair Practice** (5 short targeted drills). After passing → returns to the project step. This is the platform's core differentiator.

### Difficulty Ladder (8 levels)
1. **Recognize** — identify element in code
2. **Predict** — predict output/value
3. **Complete** — fill in blanks
4. **Modify** — change one part
5. **Repair** — fix a bug
6. **Rebuild** — write from memory without example
7. **Transfer** — apply concept in new context
8. **Explain** — teach the concept to someone

### 3-Layer Task Pattern
Each concept is practiced through:
- **Layer A: Recognition** — choose correct answer
- **Layer B: Small Edit** — change one part of existing code
- **Layer C: Build From Memory** — write code without seeing example

### Student States (during live lesson)
`Exploring` | `Stuck` | `Blocked` | `Fast` | `Fragile success` | `Silent idle` | `Done but shallow`

### Student Types
- **Passive Receiver** — reads/copies, doesn't experiment
- **Pattern Copier** — reproduces patterns without understanding
- **Active Tinkerer** — modifies, tests, asks questions (target state)

### Concept Load Score
Each lesson/part declares: new concepts, review concepts, advanced concepts. Platform warns when concept load is too high for the group level.

### Project Spine
Course organized as a meaningful project with milestones. Each milestone links to micro-skills. Students see project progress, not disconnected tasks.

---

## Content Model

```
Course (e.g., "Python", "Web Front-end")
  └─ Theme (e.g., "Variables & Data Types")
       └─ Part (e.g., "Changing values")
            └─ Step (explanation | example | practice | checkpoint | skill-gate | repair)
```

Each Part declares:
- New concept introduced
- Required previous concepts
- Concepts used but not taught here
- Concepts intentionally excluded

Each Step has a type:
- `explanation` — text + code snippets (runnable vs. explanation labeled separately)
- `example` — runnable code with annotations
- `practice` — exercise with checking + hints + solution
- `checkpoint` — "explain before continue" verification
- `skill-gate` — prerequisite micro-check before project step
- `repair` — targeted short drills for weak concepts

---

## Architecture Principles

1. **No over-engineering.** Simple modules, flat structures, no premature abstractions. The user explicitly requested this.
2. **Teacher stays in control.** AI generates drafts; teacher approves/edits before publishing. Never auto-publish AI content to students.
3. **Separate runnable from explanation code.** Every code snippet must have a type label: `runnable`, `broken-example`, `idea-sketch`, `workspace`.
4. **Tiny tasks over big tasks.** 12 tiny tasks > 1 big 90-minute task. Platform should make tiny tasks easy to create and sequence.
5. **Data > assumptions.** Track attempts, time-on-step, error types, help requests. Use real data for teaching decisions.
6. **Bilingual from day one.** All user-facing strings must use i18n keys. Ukrainian default, Russian switchable.
7. **PWA-capable.** Service worker for offline reading (Tier 1: cached content). Practice and progress sync when online.

---

## File Structure (Target)

```
/
├── apps/
│   ├── api/                    # NestJS backend
│   │   ├── src/
│   │   │   ├── auth/           # JWT auth, registration, approval
│   │   │   ├── users/          # User CRUD, roles (admin/teacher/student)
│   │   │   ├── groups/         # Group management
│   │   │   ├── courses/        # Course/theme/part/step CRUD
│   │   │   ├── content/        # Content management, AI generation
│   │   │   ├── progress/       # Student progress tracking
│   │   │   ├── exercises/      # Exercise checking, submissions
│   │   │   ├── lessons/        # Live lesson sessions
│   │   │   ├── help/           # Help requests and replies
│   │   │   ├── sandbox/        # Python code execution sandbox
│   │   │   └── common/         # Shared guards, pipes, decorators
│   │   └── test/
│   └── web/                    # Vue 3 frontend
│       ├── src/
│       │   ├── views/          # Page-level components
│       │   ├── components/     # Reusable UI components
│       │   ├── composables/    # Shared logic (useAuth, useProgress, etc.)
│       │   ├── stores/         # Pinia stores
│       │   ├── api/            # API client functions
│       │   ├── i18n/           # Translation files (uk, ru)
│       │   ├── router/         # Vue Router config
│       │   └── assets/         # Static assets, fonts
│       └── public/
└── teach-platform/             # Planning docs (this directory)
```

---

## Coding Conventions

### Backend (NestJS)
- Use NestJS modules, controllers, services pattern
- DTOs for all request/response validation
- Guard-based role authorization (`@Roles('teacher')`, `@Roles('student')`)
- Consistent error responses with error codes
- All database queries through services, never from controllers
- Use class-validator for DTO validation

### Frontend (Vue 3)
- Composition API with `<script setup>` syntax
- Pinia for state management
- Vue Router with route guards for role-based access
- Component naming: PascalCase, prefix with domain (`SkillGateCheck.vue`, `LessonDashboard.vue`)
- Use `composables/` for shared reactive logic
- All API calls through `api/` layer, never directly from components

### General
- TypeScript strict mode in both apps
- No `any` types unless truly unavoidable (document why)
- Meaningful variable and function names (no `x`, `temp`, `data` without context)
- Comments: explain *why*, not *what*. Code should explain *what* by itself
- Keep functions under 30 lines when possible
- No deep nesting — extract early returns or helper functions

---

## Design System

- **Theme:** Dark mode primary (matching existing lesson style)
- **Colors:** Based on existing CSS variables:
  - Background: `#0f172a`
  - Card: `rgba(30, 41, 59, 0.8)` (glassmorphism)
  - Accent: `#6366f1` (indigo)
  - Text: `#f1f5f9`
  - Muted: `#94a3b8`
  - Border: `rgba(255,255,255,0.1)`
  - Success: `#22c55e`
  - Warning: `#f59e0b`
  - Error: `#ef4444`
- **Radius:** 8px (inputs/buttons), 16px (cards)
- **Font:** Inter or system-ui
- **Glassmorphism:** backdrop-filter on cards, subtle borders
- **Animations:** Subtle transitions (200-300ms), no heavy animations that distract from learning

---

## What NOT to Build

- Payment system
- Parent accounts
- Public student profiles / social features
- Student-to-student chat
- Course marketplace
- Complex certificates / badges
- Full native mobile app
- Collaborative editing
- Third-party integrations (LMS, Slack, etc.)

---

## Security Rules

- Never expose student emails to other students
- Teacher approval required before student can access content
- Python sandbox must be isolated (no filesystem, no network, time-limited)
- Rate-limit AI generation calls
- Sanitize all user-generated content (XSS prevention)
- JWT tokens with reasonable expiry, refresh tokens

---

## Testing Priorities

Focus testing effort on:
1. Exercise checking correctness (student should not pass with wrong code)
2. Progress tracking accuracy (student should never lose progress)
3. Role authorization (student should never see teacher tools)
4. Content model integrity (published content should be complete)

Lower priority:
- UI snapshot tests
- E2E for every flow (manual testing is OK for v1)

---

## Key Decisions Log

| Decision | Choice | Reason |
|---|---|---|
| Individual lessons | Model as group of one | Simpler data model, same API |
| Content language | Monolingual content, bilingual UI | Content is created per-group anyway |
| Real-time dashboard | WebSocket with polling fallback | Teacher needs instant visibility |
| AI to student directly | No. Teacher-approved hints only | Trust and safety |
| First exercise types | Text output + multiple choice | Easiest to auto-check |
| Code execution | Server-side sandbox only | Security, no client-side eval |
