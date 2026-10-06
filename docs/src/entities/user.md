# User

The user entity has separate representations for submitted credentials, database persistence, and authenticated session data. Keeping these representations distinct prevents internal authentication fields from reaching the client.

[[toc]]

## Representations

| Representation | Fields | Purpose |
| --- | --- | --- |
| Credentials | `username`, `password` | Input accepted by registration and log-in endpoints. |
| Database user | `id`, `username`, hashed `password`, `createdAt`, `updatedAt` | Server-only entity persisted in SQLite. |
| Authenticated user | `id`, `username` | Public user stored in the session and returned by authentication endpoints. |

Never use `DbUser` as an API response type or session user. Its `password` field is an internal password hash and must remain on the server.

## Credentials

[`UserCredentialsSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/users/credentials.ts) is derived from the base user schema by selecting `username` and `password`. It validates request bodies for both authentication endpoints.

The corresponding `UserCredentials` type is derived from the schema in [`shared/types/users.ts`](https://github.com/hahavenn/better/blob/main/shared/types/users.ts). Validation errors use `UserCredentialsValidationResult`, which provides structured issues for mapping server validation messages to individual frontend fields.

The username:

- Must be a non-empty string.
- May contain Unicode letters, numbers, underscores, and hyphens.
- Must not exceed `MAX_USERNAME_LENGTH`.
- Must be unique in the database.

The submitted password must be a non-empty string and must not exceed `MAX_PASSWORD_LENGTH`. Password confirmation exists only in the registration UI and is not part of the server credentials schema.

## Zod schemas

User schemas live in [`shared/schemas/users/`](https://github.com/hahavenn/better/tree/main/shared/schemas/users):

- `_.ts` defines the base user shape and the shared username, password, and timestamp constraints.
- `_id.ts` defines the UUID v4 user identifier.
- `credentials.ts` derives the authentication request shape from the base schema.

The base schema uses `z.strictObject`, so unexpected credential properties are rejected. Entity timestamps require millisecond-precision ISO strings through `z.iso.datetime({ precision: 3 })`.

See the [entity schema guide](../developerGuidelines/entitiesSchemas.md) for the project-wide Zod conventions.

## Database entity

The Drizzle table is defined in [`server/db/schemas/users.ts`](https://github.com/hahavenn/better/blob/main/server/db/schemas/users.ts). It stores:

- `id` as the primary UUID v4 identifier.
- `username` as a unique, non-null value.
- `password` as a non-null password hash.
- `createdAt` and `updatedAt` as UTC ISO timestamp strings.

`DbUser` is inferred from this table with Drizzle's `$inferSelect` in [`server/types/user.ts`](https://github.com/hahavenn/better/blob/main/server/types/user.ts). It is a server-only type used by repositories, services, guards, and test database helpers.

## Password handling

Registration passes validated credentials to the user service. `UsersService.createUser` generates the user ID and timestamps and hashes the password with `hashPassword` before calling the repository.

Log-in retrieves only the authentication fields required for verification and compares the submitted password with the stored hash through `verifyPassword`.

The plain password must never be persisted, logged, placed in session data, or returned by an endpoint. The stored hash must never leave server-only code.

## Authenticated user and session

[`shared/types/auth.d.ts`](https://github.com/hahavenn/better/blob/main/shared/types/auth.d.ts) augments the `User` type provided by `nuxt-auth-utils`. The authenticated user contains only:

```ts
{
  id: string;
  username: string;
}
```

After successful registration or log-in, the endpoint calls `setUserSession` with this public representation. `nuxt-auth-utils` manages the session cookie using the session configuration in `nuxt.config.ts`.

Protected endpoints read the session through `ensureAuth(event)`, which returns the authenticated user ID or throws `401 Unauthorized`.

## Authentication endpoints

### Register

`POST /api/users/auth/register` validates credentials, creates the database user, starts the user session, and returns the authenticated user with `201 Created`.

Expected error statuses include:

- `409 Conflict` when the username already exists.
- `422 Unprocessable Content` when credentials fail validation.
- `500 Internal Server Error` for an unexpected failure.
- `503 Service Unavailable` for a retryable database failure.

Source: [`server/api/users/auth/register.post.ts`](https://github.com/hahavenn/better/blob/main/server/api/users/auth/register.post.ts)

### Log in

`POST /api/users/auth/log-in` validates credentials, finds the authentication fields by username, verifies the password, starts the user session, and returns the authenticated user with `200 OK`.

Expected error statuses include:

- `401 Unauthorized` when the password is invalid.
- `404 Not Found` when the username does not exist.
- `422 Unprocessable Content` when credentials fail validation.
- `500 Internal Server Error` for an unexpected failure.
- `503 Service Unavailable` for a retryable database failure.

Source: [`server/api/users/auth/log-in.post.ts`](https://github.com/hahavenn/better/blob/main/server/api/users/auth/log-in.post.ts)

The success response types live in [`shared/apiResponses/users/auth/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses/users/auth). Both responses contain only `id` and `username`.

## Server layers

User functionality follows the standard API architecture:

```text
auth endpoint → credentials validator → user service → user repository → users table
```

[`server/services/users/`](https://github.com/hahavenn/better/tree/main/server/services/users) owns password hashing and verification, entity construction, selection of authentication fields, and construction of the public authenticated user.

[`server/repositories/users/`](https://github.com/hahavenn/better/tree/main/server/repositories/users) owns user creation and database lookup by username. No endpoint or service accesses the users table directly.

See the [API architecture guide](../developerGuidelines/api/architecture.md) for the general layer responsibilities.

## Tests

API tests for registration and log-in live in `tests/api/users/auth/`. Service and repository behavior is covered separately under `tests/unit/services/users/` and `tests/unit/repositories/users/`.

Use the helpers in `tests/helpers/users/` to register users, log in, inspect database records, and compare user data. Database assertions may inspect the stored password hash, but public-response assertions must verify that password and timestamp fields are not exposed.

See the [API testing guide](../testing/api.md) for shared test conventions.
