# Common API rules

## Authentication and ownership

Protected endpoints begin with `ensureAuth(event)`. The guard returns the authenticated user ID or throws `401 Unauthorized`.

Use dedicated guards for route-parameter validation, ownership, and entity relationships. Ownership checks generally return `404 Not Found` when exposing the existence of another user's entity would reveal information.

Do not duplicate guard logic inside endpoint handlers.

## Errors

Throw HTTP errors with `createError`. Provide the appropriate `status`, a stable and useful `statusText`, and `data` only when the client needs structured error context.

Map expected service and repository failures explicitly. Retryable database failures such as `SQLITE_BUSY` use `503 Service Unavailable`; unexpected internal failures use `500 Internal Server Error`.

Unhandled errors are recorded by the project logger. Do not catch an error merely to log and rethrow it unless the catch block also performs meaningful mapping or recovery. See the [logging guide](/logs.html).

## Status codes

Set successful non-default statuses explicitly with `setResponseStatus`. Common responses include:

- `200 OK` for successful reads and updates that return a body.
- `201 Created` after successful creation.
- `204 No Content` after a successful operation that returns no body.
- `207 Multi-Status` when a batch operation contains both successful and failed items.
- `400 Bad Request` for invalid request data.
- `401 Unauthorized` when there is no valid authenticated session.
- `403 Forbidden` when an authenticated user is not allowed to submit the requested operation and revealing the resource is not a concern.
- `404 Not Found` for missing resources and ownership checks that conceal resource existence.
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

Every table or feature whose records belong to a user directly through `userId` or transitively through another owned entity participates in account deletion. Provide a transaction-aware repository cleanup handler and register it in `server/services/users/__deleteDataTransactionRunners.ts` in the same change that introduces the data.

Cleanup handlers receive the existing account-deletion transaction and authenticated user ID. They delete only their own domain in foreign-key order, return the standard repository result, and never open a nested transaction. Account deletion runs every registered handler before deleting the user, so any failure rolls back the complete operation.

Extend the account-deletion API test with representative records from the new domain and verify both that the deleted user's records are gone and that another user's records remain intact.

See the [API testing guide](/testing/api.html) for file organization, helpers, database lifecycle, and commands.
