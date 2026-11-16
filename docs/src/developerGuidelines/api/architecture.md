# API architecture

Endpoint dependencies flow in one direction:

```text
server/api → shared validators → server guards → server services → server repositories → database
```

Do not skip layers merely to shorten an implementation, and never introduce a dependency from a lower layer back to a higher one.

Development-only `.dev.ts` endpoints under `server/api/dev/` are an explicit exception: they may perform a narrowly scoped tooling operation directly, including database access, without creating production layers solely for that route. See [Dev API](./dev.md).

## Endpoints

Files in `server/api/` define the HTTP boundary. A production endpoint reads the request, invokes validation and guards, calls a service, maps the result to an HTTP response, and declares its OpenAPI metadata.

Production endpoints do not contain database queries or reusable business logic. Development-only handlers follow the exception above.

Reusable body readers report parsing, size and format failures through `CustomError` without selecting HTTP response statuses. The endpoint maps these reasons to its documented responses; for example, the bounded form reader reports `INVALID`, `TOO_LARGE` and `UNSUPPORTED`, which the error-report endpoint maps to 400, 413 and 415.

## Validators

Zod schemas in `shared/schemas/` are the source of truth for data shapes. Thin functions in `shared/validators/` parse unknown input and return the project's validator result shape.

Validators are shared across server, client, and tests. See [Validation](./validation.md) for placement and composition rules.

## Guards

Guards in `server/guards/` enforce request-level preconditions such as authentication, route-parameter validity, ownership, and relationships between entities. They return validated data when useful and throw an HTTP error when the condition is not satisfied.

Protected endpoints begin with `ensureAuth(event)`. Validate route parameters before performing ownership or relationship checks.

The authentication boundary adapts the existing endpoints' `H3Event` through Nuxt's `defineEventHandler` bridge. Session reading, validation and invalidation then share `RequestEvent` from `nuxt/server`, including the event supplied by the auth-utils fetch hook. Session helpers use the matching `nuxt/server` cookie and error functions; do not pass a portable event to legacy helpers from `#imports`. The rest of the endpoint may continue using its original H3 event.

## Services

Services in `server/services/` contain business logic and coordinate repositories and other services. Endpoint handlers call services rather than repositories directly.

Services return successful data or business errors to their caller. They do not construct HTTP errors or select response statuses: endpoints map service results to HTTP, while background callers handle those results without an HTTP response. Private service methods live in `__*.ts` modules, and `index.ts` assembles the service object from them.

Type registries that require service behavior also belong in `server/services/`.

## Repositories

Repositories in `server/repositories/` are the only production application layer that accesses the database directly. They contain queries, persistence operations, transactions, and database-error mapping.

A repository must never import a service or another higher layer. When higher-layer work must run inside a repository transaction, the repository accepts a callback and the service builds and passes that callback.

## Shared API types

Successful response types live in [`shared/apiResponses/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses) and mirror the API route structure. Endpoint handlers declare their return types with these shared definitions so the same contract can be used by the server, client, and tests.

Types used by both client and server belong in `shared/types/`. Types that reference server-only values or describe server-internal entities belong in `server/types/`.
