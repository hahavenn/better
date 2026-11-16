# User

The user entity has separate representations for submitted credentials, database persistence, and authenticated session data. Keeping these representations distinct prevents internal authentication fields from reaching the client.

[[toc]]

## Representations

| Representation     | Fields                                                                                          | Purpose                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Credentials        | `username`, `password`                                                                          | Input accepted by registration and log-in endpoints.                                                         |
| Database user      | `id`, `username`, hashed `password`, `sessionVersion`, `createdAt`, `updatedAt`                 | Server-only entity persisted in PostgreSQL.                                                                  |
| Authenticated user | `id`, `username`                                                                                | Public user stored in the session and returned by authentication endpoints.                                  |
| User settings      | `acknowledgedSpaceTutorials`, `animationsDisabled`, `infoToastsEnabled`, `successToastsEnabled` | Public per-user application preferences and tutorial acknowledgements persisted separately from credentials. |

Never use `DbUser` as an API response type or session user. Its `password` field is an internal password hash and must remain on the server.

## Credentials

[`UserCredentialsSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/users/credentials.ts) is derived from the base user schema by selecting `username` and `password`. It validates request bodies for both authentication endpoints.

The corresponding `UserCredentials` type is derived from the schema in [`shared/types/users.ts`](https://github.com/hahavenn/better/blob/main/shared/types/users.ts). Validation errors use `UserCredentialsValidationResult`, which provides structured issues for mapping server validation messages to individual frontend fields.

The username:

- Must be a non-empty string.
- May contain Unicode letters, numbers, underscores, hyphens, `@`, and dots (`.`). These characters may appear in any position and repeat; usernames consisting only of `@` and/or dots are also valid.
- Must not exceed `MAX_USERNAME_LENGTH`.
- Must be unique in the database.

Email-shaped usernames such as `ivan@example.com` are ordinary case-sensitive usernames; no email format validation or email verification is performed. Spaces and other characters outside the allowed set remain invalid.

The submitted password must be a non-empty string and must not exceed `MAX_PASSWORD_LENGTH`. Password confirmation exists only in the registration UI and is not part of the server credentials schema.

## Zod schemas

User schemas live in [`shared/schemas/users/`](https://github.com/hahavenn/better/tree/main/shared/schemas/users):

- `_.ts` defines the base user shape and the shared username, password, and timestamp constraints.
- `_id.ts` defines the UUID v4 user identifier.
- `credentials.ts` derives the authentication request shape from the base schema.
- `verifyPassword.ts`, `updateUsername.ts`, and `updatePassword.ts` define the strict bodies accepted by account-security endpoints.

The base schema uses `z.strictObject`, so unexpected credential properties are rejected. Entity timestamps require millisecond-precision ISO strings through `z.iso.datetime({ precision: 3 })`.

See the [entity schema guide](../developerGuidelines/entitiesSchemas.md) for the project-wide Zod conventions.

## Database entity

The persisted row is defined by `usersTable`:

<<< ../../../server/db/schemas/users.ts#usersTable

`DbUser` is inferred from this table with Drizzle's `$inferSelect` in [`server/types/user.ts`](https://github.com/hahavenn/better/blob/main/server/types/user.ts). It is a server-only type used by repositories, services, guards, and test database helpers.

Application preferences live in the one-to-one `user_settings` table. Its `userId` primary key references `users.id` with `ON DELETE CASCADE`; `acknowledgedSpaceTutorials` is a non-null `SpaceType[]` with an empty-array default, `animationsDisabled` is a non-null boolean with a `false` default, and `infoToastsEnabled` and `successToastsEnabled` are non-null booleans with `true` defaults. The settings row is created in the same transaction as the user, has no independent ID or timestamps, and is deleted by the database together with the user.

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

After successful registration or log-in, the endpoint replaces the session with this public representation and stores `sessionVersion` in the server-only `secure` session data. `nuxt-auth-utils` manages the sealed cookie using the session configuration in `nuxt.config.ts` and derives its sealing key from the private `runtimeConfig.appSecret`, configured through `NUXT_APP_SECRET`. See the [environment setup](../index.md#configure-the-environment) for development defaults and production secret requirements.

Protected endpoints read the session through `ensureAuth(event)`. The guard compares the private cookie version with the current database value and returns the authenticated user ID only when they match. Session fetching performs the same validation through the `nuxt-auth-utils` fetch hook. A missing user or mismatched version clears the cookie and returns `401 Unauthorized` to protected endpoints. The session-fetch hook converts that invalid-session result into a one-response `ended` signal after clearing the cookie, allowing the client to leave authenticated UI immediately; the signal is not persisted in session data. Retryable and fatal database errors do not destroy an otherwise valid session.

Both entry points use the same `RequestEvent` session-validation and invalidation chain. `ensureAuth` adapts the legacy endpoint event once through Nuxt's handler bridge; the session-fetch hook already receives the portable event. Clearing the sealed session and setting the short-lived `better-session-ended` cookie use that event's response, so both cookie changes reach the client. See [API architecture](../developerGuidelines/api/architecture.md#guards) for the boundary convention.

Changing either username or password atomically increments `sessionVersion` and issues the initiating client a replacement cookie with the new version. Previously issued cookies keep the old version and are rejected on their next session fetch or protected request.

## Authentication endpoints

### Register

`POST /api/users/auth/register` validates credentials, atomically creates the database user and default settings, starts the user session, and returns the authenticated user with `201 Created`.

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

## Account security endpoints

`POST /api/users/me/verify-password` verifies the authenticated user's current password for reusable confirmation UI and returns `204 No Content`. The target mutation still verifies the password again; confirmation is not a reusable authorization token.

`PATCH /api/users/me/username` accepts the current password and a new username. The username must differ from the current case-sensitive value and remain unique. A successful update changes `username` and `updatedAt`, increments `sessionVersion`, refreshes the current session, and returns the public authenticated user.

`PATCH /api/users/me/password` accepts the current and new passwords. The new password follows the registration rules and must differ from the current password. A successful update hashes the new password, changes `updatedAt`, increments `sessionVersion`, refreshes the current session, and returns the public authenticated user.

For these protected endpoints, `401` is reserved for a missing, expired, or invalidated session. An incorrect current password returns `403`, validation failures return `422`, and state conflicts such as an occupied username or unchanged credential return `409`.

Account deletion rechecks the verified `sessionVersion` while locking the user row inside one repository transaction. It deletes owned spaces first, letting their ownership cascades release shared file references, then deletes the user and lets the remaining ownership cascades remove files and settings. A changed session version stops the operation before any deletion; a later failure rolls back all preceding cascades.

## Account settings frontend

User settings are available only to authenticated users. An anonymous visitor is redirected to localized authorization with the complete attempted internal route in `backUrl`; successful log-in or registration replaces authorization in browser history and restores that path, query and hash. A missing, external, malformed or authorization-loop target safely falls back to the localized home page. The same mechanism preserves the current route when an active session ends, while direct authorization without a return target keeps the home fallback. The localized `/settings` route redirects to `/settings/account`; `/settings/application` contains application preferences and `/settings/notifications` controls optional toast notifications. The slot-based `UiSidebarLayout` renders sticky navigation beside centered content on desktop; tablet and mobile show that same navigation through a full-width sticky `UiDropdown` below the application header. `SettingsNavigation` supplies the settings registry, translated labels and localized destinations through the generic `UiNavigation`/`UiNavigationItem` slots for both locations. Desktop shows subsections only for the active section; the dropdown shows all subsections and marks current locations with checkmarks. Selecting a section or subsection closes the dropdown, and the settings page creates one `useNavigation` controller so busy feedback finishes even after the dropdown content unmounts. Generic navigation owns link styling, current-location matching and native activation handling; settings-owned action logging runs through the controller before actual transitions. Subsection links retain the localized section path and hash.

The account page contains separate username and password subsections. `UsernameForm` asks for the new username twice and opens the reusable `PasswordConfirmDialog` before sending the update. The target username endpoint verifies the current password again, so successfully completing the dialog is not treated as a reusable authorization token. `PasswordForm` collects the current password and the new password twice; its readonly username field and `autocomplete` values preserve browser password-manager semantics. Both forms highlight invalid fields, focus the first invalid control, show one current error below the whole form, refresh the current session after success, and report success through a toast.

The application page exposes “Disable animations on the site”. `useUserSettingsStore` loads the authenticated user's settings during SSR, is hydrated with the same state on the client, and applies the root motion attribute before the first client frame. A failed initial load keeps the conservative no-motion state. Updates are optimistic and roll back after a failed PATCH. CSS movement and smooth scrolling stop globally; `useReducedMotion` combines the stored preference with the operating-system preference for programmatic motion. Loading indicators remain visible but static.

The notifications page separately controls successful-operation and informational toasts. `useToastsStore.show()` reads the current settings and returns `null` instead of enqueueing a disabled `success` or `info` toast. `warning` and `error` toasts are always enqueued, and individual callers cannot override this type-based policy. The page explains that invariant with a persistent informational alert. The user-settings store exposes one type-safe `update(key, value)` method and blocks other settings while its single optimistic PATCH is in flight; a failed request rolls the changed value back.

`acknowledgedSpaceTutorials` records the space types for which the user has either accepted, declined or manually started the tutorial. It suppresses future automatic offers for that type across sessions and devices without disabling manual restart from the space menu. The client updates this key through the same generic settings method; tutorial-specific behavior does not live in the store.

`GET /api/users/me/settings` returns the complete public settings object. `PATCH /api/users/me/settings` accepts a non-empty strict partial settings object and returns the complete updated object. Both endpoints require a valid session; invalid bodies return `422`, retryable database locks return `503`, and unexpected persistence failures return `500`.

The client handles an invalidated authenticated session centrally. `useSafeFetch` delegates authenticated `401` responses to `sessionLifecycle`, which deduplicates concurrent failures, clears session-dependent state, navigates to localized authorization, and shows one session-ended toast. A normal authentication failure does not enter this flow because the client was not authenticated before that request; an incorrect current password uses `403`.

## Server layers

User functionality follows the standard API architecture:

```text
user endpoint → request validator → user service → user repository → users table
```

[`server/services/users/`](https://github.com/hahavenn/better/tree/main/server/services/users) owns password hashing and verification, credential updates, entity construction, selection of authentication/session fields, and construction of the public authenticated user.

[`server/repositories/users/`](https://github.com/hahavenn/better/tree/main/server/repositories/users) owns user creation, lookup by username or ID, and atomic credential/session-version updates. No endpoint or service accesses the users table directly.

See the [API architecture guide](../developerGuidelines/api/architecture.md) for the general layer responsibilities.

## Tests

API tests for registration and log-in live in `tests/api/users/auth/`. The account-security endpoints are covered under `tests/api/users/me/`, including body validation, password verification, conflicts, timestamp updates, current-session refresh and invalidation of older sessions. Service and repository behavior is covered separately under `tests/unit/services/users/` and `tests/unit/repositories/users/`; session validation and frontend session lifecycle have focused guard, store and composable tests under `tests/unit/`.

Unit tests under `tests/unit/composables/` cover safe return-route transport, external-route rejection, fallbacks, exclusions and authentication policy. Nuxt tests under `tests/nuxt/components/settings/`, `tests/nuxt/components/user/`, `tests/nuxt/pages/` and `tests/nuxt/middleware/` cover the account forms, password confirmation dialog, settings layout, child pages, navigation and access redirects. The Playwright auth return scenario covers protected navigation, log-in, exact route restoration and browser history; scenarios under `tests/playwright/tests/settings/account/` exercise credential changes, preservation of the initiating session, account deletion, invalidation of a second session and return after re-authentication. The files directly under `tests/playwright/tests/settings/` cover redirects, responsive navigation, sticky positioning, application preferences and the account-page layout. Visual baselines cover the account page in light and dark modes on desktop, tablet and mobile.

Use the helpers in `tests/helpers/users/` to register users, log in, inspect database records, and compare user data. Database assertions may inspect the stored password hash, but public-response assertions must verify that password and timestamp fields are not exposed.

See the [API testing guide](../testing/api.md) for shared test conventions.
