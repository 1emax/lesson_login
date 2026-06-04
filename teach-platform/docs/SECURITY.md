# Security Map

This file records security boundaries that future agents should verify when
touching auth, progress, content, homework, lessons, AI generation, or sandbox
code.

## Core Boundaries

- Students must never see teacher tools.
- Students must never see other students' private data or emails.
- Students must never see draft steps or locked/pending parts by direct API.
- Student-owned writes must use JWT identity, never client-sent `userId`.
- Teacher-only APIs must be protected by guards.
- Generated content must be reviewed and approved before publication.
- Python sandbox execution must remain isolated, no-network, no-filesystem, and
  time-limited.
- User-generated content needs sanitization before rendering.

## Security Sources

- `../AGENTS.md` - durable handoff and security rules.
- `ARCHITECTURE.md` - service/guard boundary map.
- `../functionality-graph.md` - current feature/security status graph.
- `../e2e/api-role-boundaries.smoke.spec.ts` - role-boundary smoke coverage.

## When To Add More Detail

Create a deeper security doc or generated matrix when changing:

- auth or approval logic
- course assignment visibility
- step publishing or lock logic
- homework ownership
- live lesson or watch-student data
- AI generation publishing
- sandbox execution
