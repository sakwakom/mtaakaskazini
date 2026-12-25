---
name: verify
description: Standard verification checklist for Kaskazini Intel changes (migrations, pure logic tests, types, targeted lint, invariant specs, and route smoke checks).
---

# Verification Checklist

Run commands separately to keep execution fast and clear:

1. **Migration guard** (whenever a migration is added or edited):
   `node scripts/migration-guard.mjs src/migrations/<file>.ts`
2. **Pure unit tests (`node:test`)**:
   `npx --yes tsx --test src/lib/quizRatings.test.ts src/lib/quizSafety.test.ts src/lib/dataEngine/scoutingPermissions.test.ts src/lib/dataEngine/matchCompleteness.test.ts`
3. **Payload types**:
   `npm run generate:types`
4. **Targeted ESLint**:
   `npx eslint --quiet <changed files>`
5. **Architecture & schema invariants**:
   `npx vitest run tests/int/schemaLock.int.spec.ts tests/int/cspHosts.int.spec.ts tests/int/architectureInvariants.int.spec.ts --config ./vitest.config.mts`
6. **Live smoke check** (after restarting dev server):
   Verify HTTP 200 on affected routes and HTTP 401 on unauthenticated protected API routes.
