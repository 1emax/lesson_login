# Plans Map

Plans are first-class repository artifacts. For small tasks, a short chat plan
is enough. For complex product work, create or update a checked-in execution
plan under `exec-plans/active/`.

## Current Planning Sources

- `../21-working-app-implementation-plan.md` - current working-app plan.
- `../functionality-graph.md` - current functionality/status map.
- `superpowers/specs/2026-06-06-ai-pipeline-slice-roadmap.md` - current AI
  content pipeline slice order and intentionally-later backlog.
- `references/root-docs-index.md` - catalog of legacy/root planning docs.
- `exec-plans/README.md` - format for future execution plans.
- `research/README.md` - format for future deep code/design/browser audits.

## Historical Or Restricted Sources

- `../19-teacher-dashboard-implementation-plan.md` is indexed for awareness
  only. Do not open it unless the user explicitly asks.
- Any `../20-*` file is indexed for awareness only. Do not open it unless the
  user explicitly asks.
- Existing root docs remain in place to avoid breaking old references.

## When To Create An Active Execution Plan

Create an active plan when work spans multiple domains, has meaningful product
decisions, or requires browser/code/data verification. Good examples:

- AI content generation pipeline.
- Progress completion integrity.
- Skill gate and repair practice workflow.
- Course editor redesign connected to real backend behavior.
- Live lesson/watch-student state reconstruction.

## Minimum Plan Sections

- Goal
- Evidence read
- Scope and non-goals
- Current behavior
- Target behavior
- Backend changes
- Frontend changes
- Data/schema changes
- Tests and browser verification
- Risks and open questions
- Progress log
- Decision log
