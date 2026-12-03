# Dev API

Development-only endpoints support local tooling and tests, such as resetting the development database. They live in [`server/api/dev/`](https://github.com/hahavenn/better/tree/main/server/api/dev) and use the `/api/dev/` route prefix.

::: danger
Dev endpoints must never be available or called by production application code.
:::

## File naming

Use the `.dev.ts` environment suffix for every dev endpoint, for example `reset.post.dev.ts`. The suffix ensures Nitro includes the handler only in the development environment.

Do not rely on a runtime condition inside an ordinary endpoint file to protect development-only functionality.

## Route constants

Do not add dev routes to shared production endpoint constants. Test infrastructure may call a dev route from a test-only helper.

## Architecture

Dev endpoints are isolated development tools and may implement their narrowly scoped operation directly in the handler. They may access the database without a repository and do not need validators, guards, services, or repositories that would exist only to support the dev route. This keeps development plumbing out of production layers.

Keep the implementation local to the `.dev.ts` endpoint while it is used only there. If the logic becomes part of production behavior or is reused by production endpoints, move it into the normal layered architecture instead of importing the dev handler.

Dev endpoints still return typed responses and define complete OpenAPI metadata. Validate any accepted input in the handler and map failures to explicit HTTP responses.

An operation scoped to the current user still starts with `ensureAuth(event)` even though the handler may access the database directly. For example, `POST /api/dev/users/me/tutorials/reset` accepts no body or user ID, resets only the authenticated user's `acknowledgedSpaceCreationTutorial` to `false` and `acknowledgedSpaceTutorials` to `[]`, and returns both cleared acknowledgement fields for Swagger-based local verification.

## Response types

Dev response types live under [`shared/apiResponses/dev/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses/dev) and mirror the dev route structure.

## Security

Keep dev endpoints narrowly scoped and deterministic. Do not expose arbitrary file paths, SQL statements, shell commands, or other user-controlled operations. A test helper should invoke only the specific capability required by the suite.
