# Faster Foundation Methodology

This note focuses on students who reached complex topics but still do not fully understand variables, functions, and objects. The goal is faster understanding, not more theory.

## Core Principle

Do not teach fundamentals as definitions. Teach them as operations.

Students should repeatedly answer:

```text
What value is here now?
What line changes it?
What line runs?
What line only defines something for later?
What can I reuse?
What changed after this action?
```

If a student can answer these quickly, syntax becomes easier.

## The Minimum Mental Model

Before project work, students need these models:

### Variable

```text
A name that points to one current value.
```

Student must be able to:

- Read the value.
- Change the value when allowed.
- Predict value after several lines.
- Understand that changing one variable does not magically change another unless code does it.

### Function

```text
A named action/recipe that does not run until called.
```

Student must be able to:

- Identify function definition.
- Identify function call.
- Pass one value in.
- See result in output or returned value.
- Explain difference between "function exists" and "function ran".

### Object

```text
One value that groups named properties.
```

Student must be able to:

- Read a property.
- Change a property.
- Create a simple object.
- Add a property.
- Only later: call a method inside an object.

Do not start object learning with methods. A method mixes object + function + call syntax. Start with data only.

## Mastery Gates

Before a student works on a project step, they should pass tiny gates.

### Gate 1: Variables

Examples:

```text
let age = 12
age = age + 1
What is age now?
```

```text
let name = "Masha"
let greeting = "Hi " + name
name = "Olya"
What is greeting now?
```

The second example catches a common misconception: students may think `greeting` updates automatically.

### Gate 2: Function Definition vs Call

Examples:

```text
function sayHi() {
  console.log("Hi")
}

How many times does "Hi" appear before we call sayHi()?
```

```text
function addOne(x) {
  return x + 1
}

let result = addOne(5)
What is result?
```

### Gate 3: Simple Object Data

Examples:

```text
const cat = {
  name: "Barsik",
  age: 3
}

What is cat.name?
```

```text
cat.age = cat.age + 1
What is cat.age now?
```

### Gate 4: Object Creation

Student creates:

```text
const student = {
  name: "...",
  age: ...,
  city: "..."
}
```

No methods yet. No arrays yet. No DOM yet.

### Gate 5: Method

Only after object data is easy:

```text
const dog = {
  name: "Belka",
  sayHi: function() {
    console.log("Hi, I am " + dog.name)
  }
}

dog.sayHi()
```

Later, when ready, teach better method patterns. First goal is mental model, not elegance.

## The 5-Minute Diagnostic At Lesson Start

Every lesson can begin with 5 fast tasks:

1. Predict variable value.
2. Identify function call.
3. Read object property.
4. Fix one syntax error.
5. Explain one output.

The platform can grade these automatically. The teacher sees:

```text
8 students fine with variables
5 students weak with function calls
3 students weak with object reading
```

Then lesson groups itself naturally.

## The 3-Layer Task Pattern

For each concept, use:

### Layer A: Recognition

Student chooses correct answer.

```text
Which line creates the object?
Which line reads the age?
Which line calls the function?
```

### Layer B: Small Edit

Student changes one part.

```text
Change cat name.
Add city field.
Change function so it prints age.
```

### Layer C: Build From Memory

Student writes small code without seeing the full example.

```text
Create an object for yourself with name, age, and hobby.
Print one field.
```

Do not skip A and B for weak groups. They look easy to a teacher, but they build speed.

## No-Copy Reconstruction

Copying example code gives false confidence. Use this cycle:

1. Show example.
2. Ask student to run it.
3. Ask two prediction questions.
4. Hide or collapse example.
5. Student rebuilds a smaller version from memory.
6. Student compares with example.

This is faster than letting them copy full blocks because it forces retrieval.

## Tiny Repetition Beats One Big Task

Instead of one 90-minute object task, use 12 tiny tasks:

1. Read `user.name`.
2. Read `user.age`.
3. Change `user.age`.
4. Add `user.city`.
5. Create `cat` with two fields.
6. Create `dog` with two fields.
7. Print `cat.name`.
8. Print `dog.name`.
9. Add boolean field.
10. Explain why comma is needed.
11. Add `sayHi` to one object.
12. Call `sayHi`.

The student gets more wins and the teacher sees exactly where the break happens.

## Error Training

Students should learn a small error dictionary:

| Error pattern | Student-friendly meaning |
|---|---|
| Missing comma in object | One property ended, next property needs separator |
| Unexpected token | Browser met a symbol in a place where syntax is broken |
| Not defined | Code uses a name that does not exist here |
| Assignment to constant | You tried to change a value declared as not changeable |
| Is not a function | You used `()` on something that is not callable |
| Cannot read property/value | You tried to read inside something that is empty or wrong |

The platform can show friendly explanations next to native errors.

## Project Step Design Rule

Each project step should have:

- Objective.
- Prerequisite check.
- Starter code.
- One new concept.
- Three small edits.
- One independent mini-task.
- One reflection question.
- Extension task for fast students.

Example object project step:

```text
Objective: create one user object from form values.
Prerequisite: variables + object fields.
New concept: object groups related data.
Not included yet: array, storage, avatar, rendering loop.
```

## What To Do With Mixed-Speed Students

Use three paths inside the same part:

```text
Support path: recognition and small edits.
Main path: required task.
Extension path: extra feature or harder constraint.
```

Fast students should not just move far ahead in the course. They should sometimes deepen the same concept:

- Add validation.
- Add second object.
- Compare two solutions.
- Explain code to another student.
- Solve with one extra constraint.

Weak students should not be forced to stare at the big task. They should get smaller steps that still lead to the same project.

## Teacher Intervention Rule

When student is stuck, do not first explain the whole concept again. Diagnose the exact operation:

```text
Can you tell what value this variable has?
Can you point to where the function is called?
Can you read this property?
Can you find where the object starts and ends?
Can you explain the browser error in your words?
```

This finds the real missing brick.

## Platform Feature Idea: Foundation Rescue Mode

The platform should have a special short mode for weak fundamentals:

- 5-minute diagnostic.
- Micro-drills generated from missed concepts.
- Immediate feedback.
- Same concept in several forms.
- Return to project after passing.

This should not feel like punishment. It should be framed as "unlock the next project step".

## Expected Speed Improvement

Students will not become faster because lessons are shorter. They become faster when:

- The platform identifies the exact missing operation.
- They repeat that operation enough times.
- They get feedback immediately.
- They return to a meaningful project.

The goal is not to avoid hard tasks. The goal is to stop asking students to solve six hidden tasks at once.

