# AI-Assisted Content Authoring

AI should be treated as a fast junior curriculum assistant, not as the teacher. The teacher owns the final course. The platform should make AI useful by forcing it to work inside a clear educational structure.

## Core Rule

AI should never generate a big lesson blob and call it done.

Better:

```text
AI drafts structure -> teacher reviews
AI drafts one part -> teacher reviews
AI drafts tasks -> system validates shape -> teacher edits
AI drafts hints -> teacher approves
Only then content is published
```

This keeps quality high and prevents the platform from becoming a pile of generated text.

## Content Authoring Levels

The authoring system should separate decisions by level:

| Level | Teacher decision | AI assistance |
|---|---|---|
| Course | What broad area is taught | Propose full map |
| Theme | What concept cluster is next | Split into parts |
| Part | One concrete learning objective | Draft steps |
| Step | Explain/show/try/practice/check | Generate focused content |
| Exercise | What student must do | Generate variants and tests |
| Hint | How to help without spoiling | Generate hint ladder |
| Review | What to repeat later | Suggest weak-skill review tasks |

This avoids overengineering because the structure is simple, but it gives AI enough context to produce useful output.

## Recommended Content Object

Each generated part should have a compact contract:

```text
Title
Learning objective
Prerequisites
New concepts
Misconceptions to watch
Estimated time
Explanation
Worked example
Guided task
Independent task
Tests or checking rules
Hint ladder
Success feedback
Review task trigger
Extension task
Teacher notes
```

AI should fill this structure. Teacher should be able to edit any field.

## Good Inputs For AI

AI output quality depends on teacher inputs. The platform should ask for the right information instead of a blank prompt box.

Useful fields:

- Student age range.
- Current skill level.
- What students already know.
- What should not be used yet.
- Typical student mistakes.
- Desired difficulty.
- Lesson time available.
- Tone: strict, playful, calm, exam-like, project-like.
- Required language of content.
- Whether this is first explanation, review, or challenge.
- Whether the task is for individual work or live competition.

The platform can still offer one free text box, but structured fields should guide the teacher.

## Generation Workflow

### 1. Course Blueprint

Teacher enters broad area and desired outcomes. AI proposes:

- Themes in order.
- What each theme teaches.
- Expected student artifacts.
- Approximate number of parts.
- Suggested projects.

Teacher can reorder, delete, split, and merge.

### 2. Theme Plan

For one theme, AI proposes:

- Parts.
- Objective per part.
- Practice type per part.
- Which parts are required or optional.
- Review points from previous themes.

Teacher approves the theme plan before step generation.

### 3. Part Pack

For one part, AI generates:

- Explanation.
- Example.
- Guided manipulation.
- Independent task.
- Tests/checking rules.
- Hints.
- Common mistakes.
- Extension task.

This is the main generated object.

### 4. Teacher Review

Teacher sees a checklist:

- Is the objective correct?
- Is the content age-appropriate?
- Are there hidden concepts not taught yet?
- Does the task really check the objective?
- Are hints useful?
- Are tests too strict or too weak?
- Is the solution clear?

Only reviewed content can be published.

### 5. Post-Lesson Improvement

After students use the part, AI can analyze aggregated evidence:

- Many students failed test 2.
- Several students asked for help on same phrase.
- Average time was higher than expected.
- Many students viewed solution.

AI then proposes improvements:

- Add one smaller guided step.
- Rewrite explanation.
- Add a common mistake box.
- Add easier first practice.
- Split part into two parts.

Teacher still approves.

## Regeneration Should Be Scoped

"Regenerate everything" is useful early, but dangerous after editing. The platform should support scoped regeneration:

- Regenerate title only.
- Regenerate explanation only.
- Regenerate examples only.
- Regenerate task only.
- Regenerate tests only.
- Regenerate hints only.
- Make easier.
- Make harder.
- Make shorter.
- Make more visual.
- Make more practical.
- Keep structure but change story/context.

When content has teacher edits, the system should preserve them by default.

## AI Help During Lessons

AI can help with student questions, but direct automatic answers to students should be limited at first.

Safer v1 pattern:

```text
Student asks for help.
Teacher sees code, attempts, error, current step.
Teacher clicks "suggest hint".
AI drafts a hint.
Teacher sends, edits, or ignores it.
```

Later, for low-risk hints, the platform can allow teacher-approved automatic hint templates.

## Exercise Variants

For each practice task, AI should generate variants:

- Same skill, different numbers/text/context.
- Easier variant.
- Harder variant.
- Review variant for later.
- Competition variant.

This prevents copying and supports repeated practice without boredom.

Important: variants must share the same objective, otherwise progress tracking becomes meaningless.

## Tests And Checking Rules

AI can draft tests, but the platform should ask what kind of checking is needed:

| Checking type | Use when |
|---|---|
| Exact output | Beginner text-output tasks |
| Contains output | Minor formatting should not fail |
| Multiple examples | Function-like tasks |
| Structural check | Student must use required concept |
| Visual/manual checklist | Design or page tasks |
| Teacher review | Open-ended project task |

Not every task should be fully automated. Some creative tasks need a teacher rubric instead of strict tests.

## Visuals

Generated visuals should not be decoration. They should explain something:

- Flow of an algorithm.
- Relationship between data and output.
- Layout areas.
- State before/after interaction.
- Error cause.
- Step-by-step process.

Each visual request should include:

```text
Purpose
What concept it explains
What labels must appear
What should not appear
Aspect ratio
Language for labels
```

## Localization

Keep stable content identifiers separate from displayed text. This allows translation later without breaking progress.

Practical v1:

- Interface text supports two languages.
- Course content has one primary language.
- Teacher may duplicate/translate a part later if needed.

Avoid generating every lesson in two languages from the start unless it is truly needed. It doubles review work.

## Versioning

Published content should be versioned simply:

```text
Draft -> Published -> Revised
```

If teacher edits a published part, existing student progress should remain understandable. Recommended behavior:

- Minor text edits update in place.
- Task/test changes create a new version.
- Students who already completed old version keep completion.
- Teacher can ask selected students to redo new version if needed.

This prevents progress confusion.

## Content Review Checklist

Before publishing, teacher should see:

- Objective is one sentence and measurable.
- New terms are defined.
- No unexplained advanced concepts.
- Example is not too far from task.
- Task is not just copy-paste from example.
- Expected result is clear.
- Failure feedback is understandable.
- Hints go from general to specific.
- Solution exists and is correct.
- Extension task exists for fast students.
- Review task exists for weak students.

## What AI Should Not Own

AI should not decide:

- Whether a student passed an open creative project.
- Whether a student is "bad" or "lazy".
- Whether content is published.
- Whether a teacher intervention is unnecessary.
- Sensitive labels about students.
- Final educational sequence without teacher approval.

AI should propose. Teacher decides.

