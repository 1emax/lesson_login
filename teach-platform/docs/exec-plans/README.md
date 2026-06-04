# Execution Plans

Use this directory for complex implementation work that needs durable context,
progress tracking, and clear verification.

## Directories

- `active/` - plans currently being implemented or researched.
- `completed/` - finished plans that remain useful historical context.

## File Naming

Use:

```text
YYYY-MM-DD-short-feature-name.md
```

Examples:

```text
2026-06-04-ai-content-generation-pipeline.md
2026-06-04-progress-completion-integrity.md
```

## Plan Template

```markdown
# Feature Or Fix Name

## Goal

## Evidence Read

## Scope

## Non-Goals

## Current Behavior

## Target Behavior

## Backend Work

## Frontend Work

## Data Or Schema Work

## Tests And Browser Verification

## Risks

## Open Questions

## Progress Log

## Decision Log
```

Keep plans current while working. If implementation diverges from the plan,
update the plan rather than relying on chat memory.
