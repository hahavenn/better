# Unit testing

The `test:unit` command runs both Node projects: `unit` retains server execution, while `unitBrowser` selects browser branches for the upload, preview and Notes recording stores. Their include/exclude patterns prevent duplicate execution. Browser APIs such as OPFS, localStorage, Web Locks, media decoding and tus transport are supplied by in-memory doubles; Node unit tests never access the real filesystem, network or database. Actual browser persistence, original decoding, transfer offsets and layout are covered by API/Playwright scenarios.

Unit tests verify isolated logic in the Node environment. They cover server utilities and layers, shared code, standalone frontend logic, and project generators without starting Nuxt or accessing real external systems.

Tests live in [`tests/unit/`](https://github.com/hahavenn/better/tree/main/tests/unit) and generally mirror the responsibility or source structure they cover.

## Running unit tests

Run the unit project from the repository root:

```sh
npm run test:unit
```

## What belongs in unit tests

Use unit tests for behavior that can be verified without rendering Vue components or using a real filesystem, network, or database. Typical examples include:

- Utilities, composables, store logic, and shared helpers.
- Guards and validators.
- Service methods and their repository delegation.
- Repository error mapping that cannot be reproduced reliably through API tests.
- Code generators with mocked filesystem operations.

Component rendering, DOM interaction, emitted events, keyboard and focus behavior, and Nuxt injection belong in [Nuxt tests](./nuxt.md). Complete browser flows and layout-dependent behavior belong in [Playwright tests](./playwright.md).

## Isolation and mocking

Unit tests must not access real external systems. Mock filesystem, network, and database operations with `vi.mock`. Declare reusable mock functions with `vi.hoisted` when the mock factory needs them.

The unit Vitest project provides the `~~/` alias. It also resolves `#imports` to an empty test stub, so each test that relies on a Nuxt import must replace the module with `vi.mock("#imports")`.

Repository tests use the shared mocks in `tests/helpers/repositories/`. Service tests mock repositories and sibling services directly and verify exact call arguments, returned values, and propagated errors.

When mocking a Drizzle query chain, return a real `Promise` from the terminal method. Do not create a hand-written thenable object with a `then` property.

## Server-layer coverage

Every service method has a unit test, including a pure pass-through method. Assert its exact repository or sibling-service arguments and verify that successful results and errors propagate unchanged where applicable. Declare reusable mocks with `vi.hoisted` and mock the module by the same path used by the source.

Repository unit tests cover only behavior that cannot be reproduced reliably through API tests, primarily database error classification and retry or fatal mapping. Success paths and ordinary persistence behavior belong to API tests and should not be duplicated in repository unit tests.

Repository tests use `tests/helpers/repositories/__mockImports.js` for the database, logger, PostgreSQL error detection, and retry wrapper mocks. Service tests do not import this database-oriented helper; they mock their direct collaborators instead.

## File placement

Place each test according to the responsibility being tested. Examples:

- `server/guards/ensureAuth.ts` → `tests/unit/guards/ensureAuth.test.ts`
- `server/services/spaces/values/notes/__prepareToCreate.ts` → `tests/unit/services/spaces/values/notes/prepareToCreate.test.ts`
- `shared/validators/spaces/__toCreate.ts` → `tests/unit/validators/spaces/toCreate.test.ts`
- `scripts/generators/icons.ts` → `tests/unit/generators/icons.test.ts`

When an area already has test coverage, every new or changed function in that area must have its unit tests added or updated in the same task.

Do not commit focused or skipped tests. Prefer focused assertions over large snapshots, and restore real timers after every test that uses fake timers.
