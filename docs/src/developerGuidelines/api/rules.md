# Common API rules

## Authentication and ownership

Protected endpoints begin with `ensureAuth(event)`. The guard returns the authenticated user ID or throws `401 Unauthorized`.

Use dedicated guards for route-parameter validation, ownership, and entity relationships. Ownership checks generally return `404 Not Found` when exposing the existence of another user's entity would reveal information.

Do not duplicate guard logic inside endpoint handlers.

## Errors

Throw HTTP errors with `createError`. Provide the appropriate `status`, a stable and useful `statusText`, and `data` only when the client needs structured error context.

Map expected service and repository failures explicitly. Retryable PostgreSQL failures such as serialization failures (`40001`) and deadlocks (`40P01`) use `503 Service Unavailable`; unexpected internal failures use `500 Internal Server Error`.

Unhandled errors are recorded by the project logger. Do not catch an error merely to log and rethrow it unless the catch block also performs meaningful mapping or recovery. See the [logging guide](/logs.html).

## Status codes

Read Nitro’s JSON `statusMessage` for the error reason. HTTP/2 omits the HTTP/1.1 reason phrase, so `Response.statusText` may be empty.

Set successful non-default statuses explicitly with `setResponseStatus`. Common responses include:

- `200 OK` for successful reads and updates that return a body.
- `201 Created` after successful creation.
- `204 No Content` after a successful operation that returns no body.
- `207 Multi-Status` when a batch operation contains both successful and failed items.
- `400 Bad Request` for invalid request data.
- `401 Unauthorized` when there is no valid authenticated session.
- `403 Forbidden` when an authenticated user is not allowed to submit the requested operation and revealing the resource is not a concern.
- `404 Not Found` for missing resources and ownership checks that conceal resource existence.
- `422 Unprocessable Content` when an endpoint declares a domain refusal for an otherwise valid request, such as duplication unsupported by a space type. Map domain errors at their owning endpoint; `UNSUPPORTED` is not globally tied to this status.
- `500 Internal Server Error` for unexpected failures.
- `503 Service Unavailable` for retryable infrastructure failures.

Document every possible status in the endpoint's [OpenAPI metadata](./openAPI.md).

## Responses

Successful response types live in [`shared/apiResponses/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses) and mirror the API routes. Annotate handlers that return a body with the corresponding shared response type.

Return stable object shapes. Do not omit a property for one variant and include it for another variant of the same entity; return `null` where no value exists.

## Imports

Auto-imports are disabled. Import `defineEventHandler`, `defineRouteMeta`, `createError`, `readBody`, `setResponseStatus`, and other Nuxt helpers explicitly from `#imports`.

Use `~~/` for cross-root project imports. Relative imports are appropriate for siblings and include the `.js` extension.

## Tests

Every endpoint behavior must be covered by API tests under `tests/api/`, mirroring the `server/api/` structure. Cover valid requests, validation failures, authentication, ownership, missing entities, and error mapping relevant to the route.

## User-owned data lifecycle

Every table or feature whose records belong to a user directly through `userId` or transitively through another owned entity participates in account deletion. A child record with no independent lifecycle must declare `ON DELETE CASCADE` on its ownership foreign key so deleting the root user removes the complete ownership tree atomically.

Do not apply cascade automatically to every relation. Ordering links, shared entities, cross-references, and relationships requiring data transformation must explicitly use the appropriate `RESTRICT`/`NO ACTION`, `SET NULL`, or repository transaction logic. Every new foreign key must deliberately choose its parent-deletion behavior.

Add account-deletion API coverage for every new owned domain and verify both that the deleted user's records are gone and that another user's records remain intact. Space-type ownership graphs belong in `tests/api/users/me/delete/spaces/<type>.test.ts`; space deletion cascades belong under `tests/api/spaces/delete/<type>/`, keeping generic endpoint tests independent of type-specific persistence.

See the [API testing guide](/testing/api.html) for file organization, helpers, database lifecycle, and commands.
