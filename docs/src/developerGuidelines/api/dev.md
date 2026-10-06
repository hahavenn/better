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

Dev endpoints follow the same architecture as other endpoints: validate input, use guards where applicable, call services and repositories for application or database work, return a typed response, and define complete OpenAPI metadata.

Development-only status is not an exception to the rule that repositories are the only application layer that accesses the database directly.

## Response types

Dev response types live under [`shared/apiResponses/dev/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses/dev) and mirror the dev route structure.

## Security

Keep dev endpoints narrowly scoped and deterministic. Do not expose arbitrary file paths, SQL statements, shell commands, or other user-controlled operations. A test helper should invoke only the specific capability required by the suite.
