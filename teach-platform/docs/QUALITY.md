# Quality Map

Use this file for acceptance standards and verification routing. The exact
commands should still be checked against current `../package.json` before broad
changes.

## Acceptance Standard

- The workflow is implemented against real app data.
- Backend domain rules enforce important behavior, not only frontend UI.
- Role and identity boundaries are verified.
- The touched workflow is tested or manually verified in the browser.
- No production path relies on placeholders or mock-only data.
- Failures are reported plainly; do not claim success without evidence.

## Common Checks

From project root, use focused checks for the touched slice and broader checks
when shared behavior changes:

```bash
npm run typecheck --workspace apps/api
npm run typecheck --workspace apps/web
npm run build --workspace apps/web
npm run smoke
```

Focused smoke examples:

```bash
npx playwright test e2e/api-role-boundaries.smoke.spec.ts
npx playwright test e2e/learning-progress.smoke.spec.ts
npx playwright test e2e/live-help.smoke.spec.ts
npx playwright test e2e/homework.smoke.spec.ts
npx playwright test e2e/teacher-courses.smoke.spec.ts
npx playwright test e2e/teacher-users.smoke.spec.ts
```

## Future Quality Docs

If the project grows, add generated or hand-maintained quality artifacts here:

- feature coverage matrix
- route authorization matrix
- current smoke-test status
- known flakes and reproduction notes
- performance/browser QA notes
