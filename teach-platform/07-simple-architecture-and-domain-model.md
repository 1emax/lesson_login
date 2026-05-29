# Simple Architecture And Domain Model

This note stays technology-agnostic. It describes responsibilities, data, and boundaries without naming implementation languages or libraries.

## Architecture Opinion

Use a simple modular application with one main product surface and one isolated execution boundary.

```text
User interface
  -> Main application
      -> Identity and roles
      -> Course authoring
      -> Learning runtime
      -> Progress tracking
      -> Lesson sessions
      -> Help requests
      -> AI authoring assistant
      -> Analytics summaries
      -> Notifications
  -> Execution boundary for student code/checks
  -> Database
  -> File/asset storage
```

This keeps the product understandable. The execution boundary is separate because student code is untrusted. Everything else can start as one application with clear internal modules.

## Main Modules

### 1. Identity And Access

Responsibilities:

- Registration.
- Login.
- Account approval by teacher/admin.
- Role: student, teacher, admin.
- Personal interface language.
- Basic profile.

Keep it simple. No social login, no complex organization tree, no payment role.

### 2. Groups And Enrollments

Responsibilities:

- Create groups.
- Assign students to groups.
- Assign course/track to group.
- Support individual student as group of one.
- Store teacher ownership.

This simplifies lesson handling because every live lesson belongs to a group, even if that group has one student.

### 3. Course Authoring

Responsibilities:

- Manage courses, themes, parts, and steps.
- Keep draft and published states.
- Store teacher notes.
- Store AI-generated drafts.
- Store manually edited final content.
- Version important task/checking changes.

Authoring is teacher-facing. Students should only see published content.

### 4. Learning Runtime

Responsibilities:

- Show the next available part.
- Render each step type.
- Save progress.
- Run/check exercises.
- Reveal hints.
- Unlock next step/part.
- Mark weak parts for review.

This module is the student experience.

### 5. Exercise Checking

Responsibilities:

- Accept student answer/code/work.
- Send executable work to isolated boundary when needed.
- Apply checking rules.
- Return result, output, errors, and friendly feedback.
- Store submission.

Checking should support both automated and teacher-reviewed exercises.

### 6. Lesson Session

Responsibilities:

- Start/end live lesson for a group.
- Track active students.
- Track current location per student.
- Show real-time lesson board.
- Broadcast teacher screen intervention / live cursor state (Watch Student mode).
- Record lesson summary.

This is not the same as course progress. A student can make progress outside a live lesson, but the lesson session answers: "what is happening now?"

### 7. Help Requests

Responsibilities:

- Student asks for help from a specific step.
- Capture current work, attempts, and error.
- Notify teacher.
- Allow teacher response.
- Optionally request AI-suggested hint.
- Store resolution.

Help should stay attached to context. A message like "I do not understand" is not enough; teacher needs the exact step and current work.

### 8. AI Authoring Assistant

Responsibilities:

- Generate course/theme/part drafts.
- Regenerate scoped sections.
- Suggest hints.
- Suggest post-lesson improvements.
- Generate group & individual Homework tasks.
- Track prompt versions and generation logs for A/B testing models.
- Store generation inputs and outputs.
- Track cost/usage.

This module should never publish directly to students.

### 9. Analytics Summaries

Responsibilities:

- Per-student progress.
- Per-group progress.
- Weak concepts.
- Hard tasks.
- Time spent.
- Attempts and hint usage.
- Lesson summary.

Start with simple summaries. Avoid huge analytics dashboards at first.

### 10. Notifications

Responsibilities:

- New registration waiting approval.
- Help request.
- Teacher reply.
- Lesson started.
- Competition started.
- Student stuck.

Prefer in-app notifications for v1.

## Domain Model

Recommended core entities:

```text
User
Group
Enrollment
Course
Track
Theme
Part
Step
Exercise
TaskVariant
CheckingRule
Hint
Solution
ProgressRecord
Submission
HelpRequest
UnlockRequest
LessonSession
LessonPresence
ContentVersion
AIJob
AIPromptVersion
AIGenerationLog
HomeworkTask
Asset
TeacherNote
ReviewItem
Competition
CompetitionResult
```

Not every entity needs to become a separate table/object immediately. This is a conceptual model.

## Important Relationships

```text
User -> Enrollment -> Group
Group -> assigned Course/Track
Course -> Theme -> Part -> Step
Step -> optional Exercise
Exercise -> CheckingRule
Exercise -> Hint list
Exercise -> Solution
User + Part/Step -> ProgressRecord
User + Exercise -> Submission
User + Step -> HelpRequest
Group -> LessonSession
LessonSession -> LessonPresence
Part/Step/Exercise -> ContentVersion
AIJob -> generated draft content
```

## State Machines

State machines keep the product understandable.

### Content State

```text
draft -> ready_for_review -> published -> revised -> archived
```

Only published content is visible to students.

### Student Progress State

```text
locked -> pending_unlock -> not_started -> in_progress -> completed
                                                       -> needs_review
                                                       -> blocked
```

"Needs review" is not failure. It means student moved forward but should repeat later.

### Help Request State

```text
open -> teacher_viewed -> answered -> resolved
                      -> dismissed
```

### Lesson Session State

```text
scheduled -> live -> ended -> summarized
```

### Exercise Attempt State

```text
started -> submitted -> passed
                    -> failed_retry_allowed
                    -> failed_hint_recommended
                    -> solution_available
```

## Event Model

Even in a simple app, events are useful for live dashboard and analytics.

Useful events:

```text
student_joined_lesson
student_left_lesson
student_started_step
student_completed_step
student_started_exercise
student_submitted_exercise
student_used_hint
student_viewed_solution
student_requested_help
student_requested_unlock
teacher_answered_help
teacher_approved_unlock
teacher_watching_student
student_became_idle
student_marked_stuck
part_completed
theme_completed
competition_started
competition_submitted
content_published
content_revised
```

Events do not need a complex event-sourcing architecture. They can simply be records that support the live board and later summaries.

## Execution Boundary

Student code is untrusted. Treat it as dangerous by default.

Execution boundary responsibilities:

- Run code/work in isolation.
- Apply time limit.
- Apply memory limit.
- Prevent network access unless explicitly needed.
- Prevent access to application files.
- Capture output and errors.
- Stop infinite loops.
- Return structured result.

The main application should never execute student code directly.

## Exercise Modes

Support a few broad modes instead of many special cases:

| Mode | Description |
|---|---|
| Text output | Student writes code, output is checked |
| Function behavior | System calls student-defined behavior with test data |
| Page preview | Student builds visible page/interaction, preview is isolated |
| Quiz/checkpoint | Student selects or types answer |
| Manual rubric | Teacher reviews open-ended work |
| External/local task | Platform stores instructions/progress, work happens outside |

This avoids trying to support every specialized environment inside the platform from day one.

## Progress Granularity

Track progress at three levels:

1. Part progress: useful for course map.
2. Step progress: useful for resume and live dashboard.
3. Exercise attempt progress: useful for mistakes and review.

Do not track every keystroke for v1. Autosave current work, but avoid surveillance-like tracking.

## Data Privacy

Students are minors, so keep data minimal:

- Store only what is needed for teaching.
- Avoid public profiles.
- Avoid student-to-student private messaging.
- Make teacher notes private.
- Keep submission history useful but deletable.
- Do not expose emails to other students.
- Be careful with AI prompts: include only necessary context.

## Simplicity Boundaries

Do not add these early:

- Multi-school tenancy.
- Billing.
- Parent accounts.
- Marketplace.
- Full chat.
- Full file manager.
- Full collaborative editor.
- Complex certificate builder.
- Complex achievements engine.
- Advanced role permissions.

They can be added later if the core lesson loop works.

## Suggested Internal Boundaries

Even if implemented as one application, keep code organized by product responsibility:

```text
identity
groups
courses
content-authoring
learning
exercises
submissions
lesson-sessions
help-requests
ai-assistant
analytics
notifications
assets
admin
```

The goal is not abstraction for its own sake. The goal is to prevent the learning runtime, authoring flow, and live lesson dashboard from becoming one tangled area.

## First Architecture Target

The first complete architecture should support:

- Teacher creates/publishes one theme.
- Student completes the theme.
- Automated checking works for simple tasks.
- Teacher sees live progress.
- Student can ask for help.
- Teacher can answer.
- Progress and submissions are stored.
- AI can draft content but not publish it.

If the architecture supports this cleanly, it is enough for the first real test.

