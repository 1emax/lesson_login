# MVP Roadmap And Decisions

The best MVP is not the smallest amount of code. It is the smallest version that can survive a real lesson with real students.

The first goal should be:

```text
Run one live group lesson where students work at different speeds, progress is saved, and teacher can see who needs help.
```

Everything else is secondary.

## Recommended V1 Scope

V1 should include:

- Student registration and teacher approval.
- Teacher/admin login.
- Groups, including group of one for individual lessons.
- One course/track assigned to a group.
- Course structure: themes, parts, steps.
- Manual content editing.
- AI-assisted draft generation with teacher approval.
- Student learning screen.
- Basic exercise checking.
- Hints and solution reveal.
- Progress saving.
- Live lesson dashboard.
- Help request and teacher reply.
- Simple post-lesson summary.
- Interface language switch.

V1 should not include:

- Payment.
- Parent accounts.
- Public student profiles.
- Student chat.
- Course marketplace.
- Complex certificates.
- Advanced gamification.
- Full mobile app.
- Full collaborative editing.
- Automated support for every specialized visual programming environment.

## Milestone Plan

### Milestone 0: Product Skeleton

Goal: users can enter the app and roles are clear.

Includes:

- Registration.
- Login.
- Teacher approval for students.
- Roles.
- Basic navigation.
- Interface language switch.
- Empty teacher and student dashboards.

Exit test:

```text
A student can register, wait, get approved, log in, and see assigned empty course area.
```

### Milestone 1: Course Structure And Manual Content

Goal: teacher can create a small lesson without AI.

Includes:

- Course/track creation.
- Theme creation.
- Part creation.
- Step creation.
- Step types: explanation, example, practice, checkpoint.
- Draft/published state.
- Student can see only published content.

Exit test:

```text
Teacher creates one theme with three parts. Student opens it and moves through steps.
```

Why before AI: manual authoring proves the content model. AI should fill a good structure, not compensate for a weak one.

### Milestone 2: Exercises, Checking, And Progress

Goal: students can practice and progress is meaningful.

Includes:

- Exercise editor.
- Checking rules.
- Code/work submission.
- Result display.
- Attempt count.
- Hint reveal.
- Solution reveal.
- Progress per step and part.
- Resume where student stopped.

Exit test:

```text
Student completes a part, fails one task twice, uses one hint, passes, and progress reflects that history.
```

### Milestone 3: Live Lesson Dashboard

Goal: teacher can manage different speeds in one lesson.

Includes:

- Start/end lesson session.
- Online/offline student presence.
- Current part/step per student.
- Time on current step.
- Attempt count and stuck indicators.
- Help request list.
- Teacher can view student work snapshot.

Exit test:

```text
During a lesson with several test students, teacher can identify who is stuck within 10 seconds.
```

### Milestone 4: Help Loop

Goal: student can ask for help in context, teacher can answer quickly.

Includes:

- "Need help" button on step/exercise.
- Captures current step, current work, attempts, latest error.
- Teacher reply.
- Student receives reply without losing work.
- Help request state.

Exit test:

```text
Student asks for help on failed task. Teacher sees code and sends a hint. Student continues and passes.
```

### Milestone 5: AI Authoring Assistant

Goal: AI accelerates teacher preparation but teacher stays in control.

Includes:

- Generate theme plan from teacher notes.
- Generate part pack from approved objective.
- Regenerate scoped section.
- Teacher can edit before publishing.
- Store AI drafts and final content separately.

Exit test:

```text
Teacher creates one usable part with AI assistance, edits it, publishes it, and students can complete it.
```

### Milestone 6: Lesson Summary And Improvement Loop

Goal: after lesson, teacher knows what to fix.

Includes:

- Summary per lesson.
- Who completed what.
- Who needs review.
- Hardest tasks by attempts/failures.
- Help requests grouped by part.
- Suggested content improvements.

Exit test:

```text
After a real lesson, teacher can choose what to repeat next lesson and which part needs editing.
```

### Milestone 7: Light Competitions

Goal: add fun only after core practice works.

Includes:

- Teacher starts competition from an existing exercise.
- Students receive same task.
- Submissions are timed.
- Teacher sees results.
- Optional leaderboard visibility.

Exit test:

```text
Teacher runs a 5-minute challenge without breaking normal progress tracking.
```

## Recommended Defaults For Open Decisions

| Decision | Recommended default |
|---|---|
| Individual lessons | Model as group of one |
| First audience | One teacher, but data model allows more |
| Content language | One primary content language at first, interface bilingual |
| Progress tracking | Per step, per part, per submission |
| Student code history | Keep submissions for the school year |
| First exercise support | Text-output and checkpoint tasks first |
| Visual/specialized tasks | Instructions + teacher review first |
| Real-time dashboard | Live updates with refresh fallback |
| AI to student | Teacher-approved hints only in v1 |
| Competition | Live group-only in v1 |

## First Real Course Experiment

Do not start by building the whole curriculum.

Create one small pilot theme:

```text
3 parts
5-7 steps per part
1 required practice per part
1 checkpoint per part
1 extension task per part
1 review task per part
```

Run it with one group. Measure:

- Did students understand where to go?
- Did teacher know who was stuck?
- Were hints useful?
- Were tests fair?
- Did fast students have something to do?
- Did weak students get enough practice?
- Did the platform reduce teacher chaos or add more work?

Use this evidence before expanding.

## P0, P1, P2 Backlog

### P0: Needed For First Real Lesson

- Auth and approval.
- Groups.
- Course structure.
- Published student view.
- Step progress.
- Practice submission.
- Basic checking.
- Hints.
- Help request.
- Teacher live dashboard.
- Autosave current work.

### P1: Needed For Better Teaching

- AI draft generation.
- Scoped regeneration.
- Post-lesson summary.
- Weak concept tagging.
- Review tasks.
- Extension tasks.
- Student notes.
- Teacher private notes.
- Content versioning for task changes.

### P2: Useful Later

- Competitions.
- Certificates.
- Parent view.
- More visual task checking.
- More advanced analytics.
- Reusable task library.
- Cross-group comparisons.
- Offline reading cache.

## Success Metrics

Product success should be measured by teaching usefulness, not feature count.

Useful metrics:

- Teacher can prepare a part faster than before.
- Teacher can identify stuck students during lesson.
- Students can resume without asking where they stopped.
- Fewer students wait silently.
- More students complete practice during lesson.
- Teacher can see which content was confusing.
- AI-generated content requires editing, but not rewriting from zero.

Avoid vanity metrics early:

- Total pages created.
- Number of badges awarded.
- Number of AI generations.
- Time spent in app without learning context.

## Risk-Controlled Build Strategy

Build in this order because each step reduces a different risk:

1. Manual content model reduces product/data risk.
2. Exercise checking reduces learning-value risk.
3. Live dashboard reduces classroom-use risk.
4. Help loop reduces teacher-attention risk.
5. AI authoring reduces preparation-time risk.
6. Competitions add engagement after the base works.

If AI is built first, there is a risk of generating content for a runtime that is not yet proven. If competitions are built first, there is a risk of fun without durable learning.

## The Hardest Part

The hard part is not login, dashboards, or AI generation. The hard part is making practice feel:

- Small enough to attempt.
- Clear enough to understand.
- Hard enough to learn.
- Checked fairly.
- Helpful after failure.
- Flexible for different speeds.

The platform should be optimized around that.

