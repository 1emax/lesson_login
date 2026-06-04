# TeachPlatform Docs Map

This directory is the harness-style navigation layer for TeachPlatform.
It does not replace `../AGENTS.md`; it makes the rest of the repo easier for
future agents to inspect without loading every long planning document at once.

## Operating Model

- `../AGENTS.md` remains the first-read handoff and safety file.
- Existing root `.md` files remain in place and unchanged.
- Root docs are catalogued in `references/root-docs-index.md`.
- `../pages/` remains the visual source of truth for UI work.
- `../functionality-graph.md` is the current high-level feature/status map.
- Complex future work should get an execution plan under `exec-plans/active/`.

The goal is progressive disclosure: start small, then open only the specific
product, design, architecture, or plan document needed for the current task.

## First Read Order

For most future coding tasks:

1. `../AGENTS.md`
2. `README.md` in this directory
3. The relevant map below:
   - `PRODUCT.md` for product/domain behavior
   - `DESIGN.md` for UI source-of-truth files
   - `ARCHITECTURE.md` for backend/frontend/code boundaries
   - `PLANS.md` for implementation planning
   - `QUALITY.md` for checks and acceptance standards
   - `SECURITY.md` for role, data, sandbox, and publishing boundaries

For a deep current-state audit, start with `research/README.md`, then inspect
the current code, root docs, designs, and browser behavior.

## Structure

```text
docs/
├── README.md
├── ARCHITECTURE.md
├── DESIGN.md
├── PLANS.md
├── PRODUCT.md
├── QUALITY.md
├── SECURITY.md
├── design-docs/
│   └── index.md
├── exec-plans/
│   ├── README.md
│   ├── active/
│   │   └── README.md
│   └── completed/
│       └── README.md
├── generated/
│   └── README.md
├── product-specs/
│   └── index.md
├── references/
│   ├── README.md
│   ├── harness-engineering-notes.md
│   └── root-docs-index.md
└── research/
    └── README.md
```

## Important Constraints

- Do not move, rewrite, or "clean up" existing root markdown unless the user
  explicitly asks.
- Do not open `../19-teacher-dashboard-implementation-plan.md` or any `../20-*`
  file unless the user explicitly asks.
- Do not edit or stage `../../script.js`; it belongs to the parent lesson
  directory and is unrelated to TeachPlatform.
- Treat docs as pointers until verified against current code and browser
  behavior.
