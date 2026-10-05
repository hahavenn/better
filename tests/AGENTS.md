# AGENTS.md

Testing guidelines. These rules apply to the `tests/` directory and complement the root `AGENTS.md` — cross-cutting rules live there and apply here as well.

## Testing

- Playwright E2E and visual tests live in `tests/playwright/`: shared browser
  fixtures in `fixtures/`, scenario helpers in `helpers/`, committed Linux
  baselines in `screenshots/`, and test files in `specs/`
- Playwright runs against a Nuxt app that the developer started separately.
  It uses `SERVER_BASE_URL` with `http://localhost:3000` as the fallback and
  never starts or stops the app itself
- The current Playwright project is desktop Chromium, light color scheme,
  viewport `1440×900`, device scale factor `1`, locale `en-US`, and timezone
  `Europe/Moscow`
- Playwright uses one worker (`workers: 1`, `fullyParallel: false`). Do not
  enable parallel execution: every test resets the shared `dev.db` through
  `tests/helpers/db/__reset.ts`
- Each authenticated Playwright test creates its own user after the reset and
  installs the returned session cookie in that test's browser context. The
  username is derived from the spec path (`specs/auth.spec.ts` becomes
  `pw_specs_auth`) so visible headers stay deterministic. Auth UI tests use the
  same naming helper but register through the UI instead
- An automatic browser fixture hides the `nuxt-devtools-frame` Shadow DOM host
  on every page, so the nondeterministic DevTools page-load timer is absent
  from visual baselines and diagnostic screenshots. Visual checkpoints also
  disable animations and wait for fonts and loading regions
- Update visual snapshots only with `npm run test:playwright:update` and only
  after manually reviewing the changed images

- Tests live in `tests/` and are split into Vitest projects (`vitest.config.ts`):
  - `unit` / `e2e` → `tests/{e2e,unit}/*.test.ts` and `tests/unit/**/*.test.ts` (node env; the `unit` project also defines `~~/` and `#imports` aliases)
  - `nuxt` → `tests/nuxt/` (nuxt env)
  - `api` → `tests/api/**/*.test.ts` (node env, boots the dev server via `tests/setup/api.ts`, `fileParallelism: false`)
- API tests mirror the `server/api/` structure (e.g. `tests/api/workspaces/notes/create.test.ts`)
- Inside an API test file, tests are grouped into nested `describe` blocks by test type within the top-level endpoint `describe` (files with a single test are not grouped):
  - `<field>` — one group per entity field the file's tests focus on (e.g. `name`, `description`, `type`, `afterId`, `complete`, `values`, `settings`-specific fields like `progressBar`), with tests placed consecutively inside their group
  - `createdAt & updatedAt` — both timestamps together (they share tests: `updatedAt` without `createdAt`, `set updatedAt to createdAt`, timestamp cascades, forbidden `createdAt` in patch, ordering by `createdAt`)
  - `auth` — 401 without authorization, 403, access to another user's entity (another user's workspace / note from another workspace)
  - `combined` — tests verifying an interaction of several fields at once (except timestamps), e.g. "update with all allowed properties", "with null optional properties"
  - `other` — everything else: happy paths without a field focus, body shape (not array, no body, empty body), unexpected property, route param validation, not found
  - Group order: field groups in the entity's key order (identity → content → state → relations, `createdAt & updatedAt` last among field groups), then `auth`, `combined`, `other`. Only groups that have tests are created — no empty `describe` blocks
  - `beforeAll` hooks and shared variables stay at the top-level `describe`; tests are independent (the db is reset between tests), so moving them between groups is safe
- Each entity has helpers in `tests/helpers/<entity>/` (e.g. `__create.ts`, `__getById.ts`, `__expectToMatch.ts`) — the exact set varies per entity. Reuse existing helpers instead of writing raw queries/fetches; don't assume a helper exists — check the entity's folder first, and don't create new helpers unless actually needed
- Helpers may be used for the functionality a test verifies with **valid data** (e.g. a creation test may use `WorkspacesHelper.create`). Invalid / error cases must be hardcoded against the raw endpoint instead — helpers accept only valid typed data and throw on non-2xx responses, so they cannot express them. Helpers for test data preparation (`createBaseData`) and result verification (`expectToMatch`, `getByIdFromDb`) are always allowed and encouraged
- DB is reset between tests via `tests/helpers/db/__reset.ts` (`DB_FILE_NAME=file:dev.db`)
- No test may be skipped or run in isolation (`.skip`, `.only`, `it.skipIf`, `describe.only`, focused tests, etc.) — enforced by lint rules (`noSkippedTests`, `noFocusedTests`)
- Unit tests must not touch real external systems (filesystem, network, db, etc.) — such operations are mocked via `vi.mock` (e.g. `node:fs/promises` in generator tests so nothing is written to disk; the db is covered by dedicated mocks, see below)
- Unit tests are not limited to server code — files from `shared/` and `app/` can be covered as well. They live in `tests/unit/`, grouped by the layer they test: server layers use `tests/unit/guards/` (one file per guard), `tests/unit/repositories/<entity>/`, `tests/unit/services/<entity>/` and `tests/unit/utils/` (one file per util); other code mirrors the source structure in its own folder (e.g. `shared/validators/<entity>/x.ts` → `tests/unit/validators/<entity>/x.test.ts` — one file per validator method, tested via the entity's validator object; `shared/utils/x.ts` → `tests/unit/utils/x.test.ts` if it doesn't collide with a server layer, otherwise a dedicated subfolder; `shared/helpers/<entity>/x.ts` → `tests/unit/helpers/<entity>/x.test.ts`; `scripts/generators/x.ts` → `tests/unit/generators/x.test.ts` — one file per generator). Note: `tests/unit/helpers/` contains tests for `shared/helpers/` and is not related to `tests/helpers/` (helpers for the tests themselves). The orchestrator `scripts/generators/_.ts` is not covered by unit tests (it runs all generators via top-level `await` and dynamic imports at module import time — mocking them in isolation is not possible)
- Standalone frontend logic from `app/` is covered by node-environment unit tests when it does not require rendering: utilities, store actions/state transitions and composable logic. Place tests according to the responsibility being tested (e.g. `app/utils/x.ts` → `tests/unit/utils/x.test.ts`, with a dedicated subfolder if its name collides; stores and composables mirror their source folders). Rendering, DOM interaction, emitted events, keyboard/focus behavior and Nuxt injection integration belong in `tests/nuxt/`
- UI component tests live in `tests/nuxt/components/ui/` and mirror component groups under `app/components/ui/`. Usually use one test file per component group; closely related components documented and maintained together may share one file (e.g. `UiIcon` and `UiIconText` in `Icon.test.ts`)
- Page and application-shell tests live in `tests/nuxt/pages/` and `tests/nuxt/app.test.ts`. Cover page-level orchestration: authenticated and anonymous states, conditional page modes, store interactions, navigation and repeated-action guards. Stub already-tested child components when their internal behavior is irrelevant to the page contract
- Every user-facing Vue file under `app/components/`, `app/pages/` and `app/app.vue` must have corresponding Nuxt test coverage. Purely presentational generated icon components may be covered collectively through the shared icon component tests
- Mount Nuxt components with `mountSuspended`. Explicitly unmount wrappers attached to `document.body`; tests for teleported content must also clean up their document nodes so state cannot leak into later tests
- Use fake timers for timeout, debounce and auto-dismiss behavior, and always restore real timers after the test. Prefer focused assertions over large snapshots, and do not repeat behavior already covered by a child component's own tests
- happy-dom tests must not pretend to verify real layout, computed CSS, browser navigation or other browser-only behavior. Cover those contracts with Playwright when they are important to the user flow
- Unit tests for repositories live in `tests/unit/repositories/<entity>/` and are written **only** for situations that cannot be reproduced through e2e/api tests — e.g. `fatal` and `retry` error mapping (SQLite errors like `SQLITE_BUSY`, non-SQLite failures). Such tests must cover **only** those error cases: do not test the success path (it is already covered by e2e/api tests). Example: `tests/unit/repositories/workspaces/create.test.ts`
- Unit tests for services live in `tests/unit/services/<entity>/` and mirror the `server/services/<entity>/` structure (e.g. `tests/unit/services/notes/prepareToCreate.test.ts` for `server/services/notes/__prepareToCreate.ts`). Every service method must be covered, including pure pass-through delegation to a repository (assert exact call arguments and result/error pass-through)
- Service unit tests mock repositories and sibling services via `vi.mock("~~/server/...")` with mocks declared in `vi.hoisted` — do **not** import the mocked modules into the test file (mocking works by path, unused imports fail lint). Mocked `#imports` functions (`hashPassword`, `verifyPassword`, etc.) are mocked per test file via `vi.mock("#imports")`; do not import `tests/helpers/repositories/__mockImports.js` in service tests (it mocks the db, which services never touch directly)
- When a service conditionally passes an argument to a repository (e.g. `getById` with optional `toReturn`) vs always passes it (e.g. `getWithFilters` forwards `filters` even as `undefined`), assert `toHaveBeenCalledWith` accordingly — check the service source before writing the assertion
- Test coverage follows the code: every new function/method in an already covered (or to-be-covered) area — a repository or service method, a guard, a validator, a util, a `shared/`/`app/` helper, a generator — must get a unit test in the same task, placed according to the rules above. This applies both to entities already covered by tests and to those that will be covered going forward
- When a task touches a service or repository file, also check that its unit tests (and related e2e/api tests, if affected) stay up to date — update them in the same task if behavior, signature or errors change
- The `#imports` (Nuxt auto-imports) alias is unavailable in the node test environment. In the `unit` project it is aliased to `tests/helpers/imports/__alias.ts` (empty resolution stub — in unit tests the module is fully replaced via `vi.mock`)
- Repository unit tests use shared mocks from `tests/helpers/repositories/`:
  - importing `__mockImports.js` registers both `vi.mock("#imports")` (real `isSQLiteError`, mocked `logger` → `loggerMock`, identity `withDbRetry` — otherwise `SQLITE_BUSY` tests would wait ~3s for real retry backoff) and `vi.mock("~~/server/db/index.js")` (`dbMock` with `select` / `update` / `delete` / `transaction`; each test configures only the methods it needs)
  - `__createSQLiteError.js` builds errors shaped like SQLite errors (`cause: { code, rawCode, name }`) as expected by `isSQLiteError`
- When mocking drizzle query builders, return real `Promise`s from chain methods (e.g. `where: () => Promise.reject(...)`), never hand-written thenable objects with a `then` property — they are forbidden by `noThenProperty` and break call sites like `.then((r) => r[0])`
