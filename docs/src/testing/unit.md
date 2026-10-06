# Unit testing

Unit tests verify isolated logic in the Node environment. They cover server utilities and layers, shared code, standalone frontend logic, and project generators without starting Nuxt or accessing real external systems.

Tests live in [`tests/unit/`](https://github.com/hahavenn/better/tree/main/tests/unit) and generally mirror the responsibility or source structure they cover.

## Running unit tests

Run the unit project from the repository root:

```sh
npm run test:project:unit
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

## File placement

Place each test according to the responsibility being tested. Examples:

- `server/guards/ensureAuth.ts` → `tests/unit/guards/ensureAuth.test.ts`
- `server/services/notes/__prepareToCreate.ts` → `tests/unit/services/notes/prepareToCreate.test.ts`
- `shared/validators/workspaces/create.ts` → `tests/unit/validators/workspaces/create.test.ts`
- `scripts/generators/icons.ts` → `tests/unit/generators/icons.test.ts`

When an area already has test coverage, every new or changed function in that area must have its unit tests added or updated in the same task.
