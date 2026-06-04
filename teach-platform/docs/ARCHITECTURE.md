# Architecture Map

This file points to architecture sources and stable boundaries. Verify exact
implementation details in code before changing behavior.

## Current Stack

- API: NestJS, TypeScript, Prisma, PostgreSQL, JWT auth, Socket.IO.
- Web: Vue 3 Composition API, TypeScript, Pinia, Vue Router, Axios,
  Socket.IO client, Lucide Vue.
- AI: Gemini-backed prompt service with fallback behavior where configured.
- Sandbox: backend Python execution boundary.

## Code Sources

- `../apps/api/` - NestJS backend modules, services, controllers, Prisma.
- `../apps/web/` - Vue frontend views, components, stores, router, API layer.
- `../e2e/` - Playwright smoke coverage.
- `../package.json` - workspace scripts.

## Architecture Docs

- `../02-architecture-and-system-design.md`
- `../07-simple-architecture-and-domain-model.md`
- `../15-page-schema.md`
- `../18-lock-theme-cursor-architecture.md`
- `../10-pwa-and-offline-strategy.md`
- `../functionality-graph.md`

## Boundary Rules

- Controllers pass identity/request data; services own domain rules.
- All database access goes through services, not controllers or components.
- Authorization belongs in guards or centralized service helpers.
- Never trust client-sent `userId` for student-owned writes.
- Students only see assigned courses, published steps, and accessible parts.
- Generated content becomes student-visible only after teacher approval and
  publishing.
- Frontend API calls go through the API layer, not direct Axios calls in views.

## Future Generated References

Use `generated/README.md` for generated-but-versioned reference files such as
schema snapshots, route inventories, or endpoint maps. These should be refreshed
from code rather than manually invented.
