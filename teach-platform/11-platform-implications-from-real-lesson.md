# Platform Implications From The Real Lesson File

This note converts the current lesson-file diagnosis into product features for the future teaching platform.

## Product Direction

The platform should not only store lessons. It should protect students from concept overload and protect the teacher from guessing why each student is stuck.

The strongest feature would be:

```text
Every project step has prerequisite micro-checks.
If a student fails, the platform gives targeted repair practice.
Teacher sees the exact missing concept.
```

This directly addresses the situation where students spend 90 minutes creating one object.

## Add Concept Dependencies To Content

Each part should declare:

- New concept.
- Required previous concepts.
- Concepts used but not taught here.
- Concepts intentionally not included.

Example:

```text
Part: Create user object from registration form
New concept: object data
Required: variables, input value reading
Used: DOM selection
Not included: arrays, storage, FileReader, methods
```

Then the platform can warn the teacher:

```text
This part uses 7 concepts. Too many for a weak group.
```

## Add "Concept Load" Score

For each lesson/part, the platform can show a simple score:

```text
New concepts: 1
Review concepts: 3
Advanced/browser concepts: 0
Estimated load: safe
```

Or:

```text
New concepts: 5
Review concepts: 9
Estimated load: overloaded
Suggestion: split into 4 parts
```

This would help during content authoring, especially with AI. AI often generates nice complete projects, but complete projects are often too dense for beginners.

## Add Prerequisite Gates

Before a student starts a project step, they answer 3-5 tiny checks:

- Predict output.
- Identify line role.
- Fix small syntax issue.
- Read one property.
- Write one minimal snippet.

If they pass, they continue. If not, the platform sends them to repair practice.

This saves teacher time because the platform discovers the exact weak operation before the student is lost in a larger project.

## Add Repair Practice

Repair practice should be short and specific:

```text
Weak concept: object property reading
Practice: 5 tiny tasks
Time: 3-5 minutes
Return: original project step
```

Examples:

- "Read this property."
- "Change this property."
- "Choose which output is correct."
- "Fix the missing comma."
- "Create object with two fields."

Do not send students to a long theory page when they fail a tiny prerequisite.

## Add Project Spine Mode

The current app idea is good as a project spine. The platform should let teacher define:

```text
Project: login/profile app
Milestone 1: static form
Milestone 2: read input
Milestone 3: create user object
Milestone 4: render profile
Milestone 5: store users
Milestone 6: login
Milestone 7: avatar
Milestone 8: polish
```

Each milestone then links to micro-skills.

Students see progress in a meaningful project, not disconnected tasks.

## Add "Runnable vs Explanation" Separation

The platform should keep these separate:

- Runnable starter code.
- Teacher explanation snippets.
- Broken code examples.
- Pseudo-code sketches.
- Student workspace.

In a normal file, students can confuse these. In the platform, each snippet can have a label:

```text
Runnable example
Broken example - find the bug
Idea sketch - not meant to run
Your workspace
```

This matters because beginners trust the file. If the file contains invalid explanation code, they may think the language itself is unpredictable.

## Add Skill Heatmap For Teacher

For a group, teacher should see not only part progress, but concept strength:

```text
Variables: mostly ok
Function calls: weak for 6 students
Object fields: weak for 8 students
Object methods: not ready
Loops: mixed
DOM: ok when copied, weak from memory
```

This can be calculated from micro-checks and submissions.

During lesson, this is more useful than "Part 3/8 completed".

## Add Attempt Classification

Not all wrong answers are equal. The platform should classify mistakes:

- Syntax punctuation.
- Undefined name.
- Wrong value type.
- Function not called.
- Object property typo.
- Forgot to save/change state.
- Wrong loop condition.
- Copy-paste mismatch.

At first, this can be simple pattern detection plus teacher tags. Later, AI can help classify.

The teacher dashboard can show:

```text
5 students: function not called
3 students: object comma syntax
2 students: undefined variable
```

Then teacher can address the group with one focused explanation.

## Add "Explain Before Continue" Checkpoints

Students can pass by copying. To prevent false progress, sometimes require a tiny explanation:

- "Which line creates the object?"
- "Why do we use `users.push(newUser)`?"
- "What is stored in local storage?"
- "Why does this function not run until submit?"

These should be short multiple-choice or one-sentence checks. The goal is not essays; the goal is detecting shallow copying.

## Add Lesson Authoring Warnings

When teacher or AI creates content, the platform can warn:

- This step introduces too many concepts.
- This task requires a function before functions were checked.
- This example uses method syntax before object fields are mastered.
- This code contains non-runnable pseudo-code inside runnable area.
- This project step may be too large for one lesson.

This does not block the teacher. It helps decision-making.

## Add "From Example To Independent" Modes

For each code example, the platform can generate practice modes:

1. Read only.
2. Run and observe.
3. Change one value.
4. Fill blank.
5. Fix bug.
6. Rebuild without seeing example.
7. Apply to project.

The current lesson file jumps too quickly toward apply-to-project. The platform should make the middle steps easy to create.

## Add Fast Student Extensions

For the login/profile project, fast students could get:

- Add age calculation from birth date.
- Add theme color field to profile.
- Add profile edit mode.
- Add search in user list.
- Add sorting by name.
- Add password visibility toggle improvements.
- Add small validation messages near fields.

These extensions keep fast students busy without forcing the whole group to rush.

## Add Weak Student Support Variants

For weak students, same project step can become smaller:

Original:

```text
Create cat and dog objects with many fields and sayHi method.
```

Support variant:

```text
Create one cat object with name and age.
Print cat.name.
Change cat.age.
```

Then:

```text
Add dog object.
Add color.
Add boolean.
Only then add sayHi.
```

They still reach the same concept, but without overload.

## Add Teacher "Stop And Repair" Button

During live lesson, if many students fail the same prerequisite, teacher can pause the current project path and launch a 5-minute repair round:

```text
Repair round: function calls
Students receive 5 tiny tasks
Teacher sees live results
After pass, return to project
```

This is more efficient than explaining generally for 20 minutes while some students understand and others are still lost.

## AI Authoring Should Use Lesson Evidence

After this kind of lesson, teacher should be able to ask AI:

```text
Students spent too long creating objects.
They confused variables, functions, and object methods.
Create a smaller repair sequence before the project step.
```

AI should propose:

- Diagnostic tasks.
- Micro-drills.
- Simpler examples.
- A split project sequence.
- Common errors and hints.

This is more useful than asking AI to generate another full lesson.

## One Strong Product Feature Name

Possible feature:

```text
Skill Gate
```

Meaning:

```text
Before project step, check the needed skill.
If missing, repair it.
Then continue the project.
```

This could become a core differentiator of the platform.

