# Product Map

This file is a product/domain navigation map, not the full product spec.
Use it to decide which source to open next.

## Primary Sources

- `../idea.txt` - original product idea and AI-assisted course creation goal.
- `../21-working-app-implementation-plan.md` - current working-app direction.
- `../functionality-graph.md` - current functionality/status graph.
- `product-specs/index.md` - domain-by-domain product source map.
- `DESIGN.md` - UI source-of-truth map.

## Core Product Invariants

- The app is a real teacher/student platform, not a static prototype.
- Primary teacher/admin user is Yevhen; students are teenagers learning Python
  and Web/front-end development.
- Course content is primarily AI-drafted with teacher review and approval.
- AI must never publish directly to students.
- Skill gates and repair practice are central to the learning model.
- Homework is a positive confidence-building workflow, not punishment.
- Locked content and draft content must stay hidden from students.
- Live lesson state should help the teacher act on real progress data.

## Product Areas

- Student learning loop: assigned courses, locks, steps, practice, checkpoint,
  sandbox runs, submissions, help requests.
- Teacher operating loop: dashboard, groups, pending users, unlocks, live
  lesson state, homework, course editing.
- AI content loop: theme plan generation, part/step generation, regeneration
  with comments, teacher approval, generation logging.
- Progress loop: step progress, part progress, attempts, help, concept
  weakness, repair practice, homework feedback.

## What To Avoid

Do not prioritize payment, parent accounts, public student profiles, course
marketplace, complex badges, native mobile, collaborative editing, or broad
third-party integrations unless the user changes scope.
