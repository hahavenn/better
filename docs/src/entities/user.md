# User

The user entity has separate representations for submitted credentials, database persistence, authenticated session data, application preferences and a private profile. Keeping these representations distinct prevents internal authentication fields from reaching the client.

[[toc]]

## Representations

| Representation     | Fields                                                                                                                                                                                                                                                                                 | Purpose                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Credentials        | `username`, `password`                                                                                                                                                                                                                                                                 | Input accepted by registration and log-in endpoints.                                                         |
| Database user      | `id`, `username`, hashed `password`, `sessionVersion`, `createdAt`, `updatedAt`                                                                                                                                                                                                        | Server-only entity persisted in PostgreSQL.                                                                  |
| Authenticated user | `id`, `username`, `groups`                                                                                                                                                                                                                                                             | Public user stored in the session and returned by authentication endpoints.                                  |
| Private profile    | `avatar`, `about`, `birthDate`, `emails`, `fullname`, `gender`, `links`, `phones`                                                                                                                                                                                                      | Owner-only biography and personal information; saved together, separate from credentials and cookies.        |
| User settings      | `acknowledgedSpaceCreationTutorial`, `acknowledgedSpaceTutorials`, `animationsDisabled`, `dateFormat`, `infoToastsEnabled`, `relativeDatesEnabled`, `successToastsEnabled`, `themePalette`, `timeFormat`, `timeSecondsEnabled`, `timeZone`, `uploadsAutoExpandEnabled`, `weekStartsOn` | Public per-user application preferences and tutorial acknowledgements persisted separately from credentials. |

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
- `profile/` defines the strict complete-profile and labeled-entry contracts.
- `verifyPassword.ts`, `updateUsername.ts`, and `updatePassword.ts` define the strict bodies accepted by account-security endpoints.

The base schema uses `z.strictObject`, so unexpected credential properties are rejected. Entity timestamps require millisecond-precision ISO strings through `z.iso.datetime({ precision: 3 })`.

See the [entity schema guide](../developerGuidelines/entitiesSchemas.md) for the project-wide Zod conventions.

## Database entity

The persisted row is defined by `usersTable`:

<<< ../../../server/db/schemas/users.ts#usersTable

`DbUser` is inferred from this table with Drizzle's `$inferSelect` in [`server/types/user.ts`](https://github.com/hahavenn/better/blob/main/server/types/user.ts). It is a server-only type used by repositories, services, guards, and test database helpers.

Application preferences live in the one-to-one `user_settings` table. Its `userId` primary key references `users.id` with `ON DELETE CASCADE`; `acknowledgedSpaceCreationTutorial` is a non-null boolean with a `false` default, `acknowledgedSpaceTutorials` is a non-null `SpaceType[]` with an empty-array default, `animationsDisabled` is a non-null boolean with a `false` default, and `infoToastsEnabled` and `successToastsEnabled` are non-null booleans with `true` defaults. `themePalette` is non-null text with a `neutral` default; application validation accepts generated palette names and `random`. The initial migration creates this column with its required neutral default. `uploadsAutoExpandEnabled` is a non-null boolean with a `true` default; it controls automatic expansion of the shared upload panel. The settings row is created in the same transaction as the user, has no independent ID or timestamps, and is deleted by the database together with the user.

## Groups and administrative access

An account can belong to multiple groups. PostgreSQL stores groups in `groups` (`id`: UUID v4, `name`: display text) and memberships in `user_groups` (`groupId`, `userId`). The pair is unique; both IDs reference existing rows. Deleting an account cascades to its memberships while preserving groups and other accounts. Deleting a referenced group is restricted until its memberships are explicitly removed. Display names have no authorization meaning.

The public authenticated user always contains `groups`, an array of current group UUIDs; ordinary registration returns `[]`. Credentials still accept only `username` and `password`: registration, log-in, profile and settings cannot be used to assign memberships. Password and username changes return the same public representation and preserve memberships when replacing the initiating session.

The administrative group's UUID is generated once and fixed in `USER_GROUP_IDS.ADMIN` under `shared/constants/userGroups.ts`. The initial migration seeds that UUID, and `db:generate:initial` reproduces the seed. Other groups can use the database's generated UUID default. Administrative access is determined by the central `ADMIN_ACCESS_GROUP_IDS` allowlist and shared `hasAdminAccess(groupIds)` function; add another group UUID there to permit that group. Creating or renaming a group alone never grants access. Per-action permissions and group-management UI/API are future work.

### Assign the first administrator

1. Register a normal account and choose its username and password.
2. Read its UUID from `user.id` in the authenticated `/api/_auth/session` response.
3. Set the private process environment variable `NUXT_ADMIN_USER_ID` to that account UUID and restart the application. For example, pass it in the shell environment of the existing application launch command. The development script loads `.env.example`; a value stored only in a different dotenv file is not implicitly selected by that command.
4. Sign in through the existing form using the registered username and password, then open `/admin`.

Startup idempotently adds the existing account to the administrator group. It never creates credentials or a separate administrative account. Empty configuration disables assignment; an invalid UUID or missing account grants nothing and produces a diagnostic without the configured value. A later-created account requires another application start. Changing the configured UUID adds the new account without removing old memberships. Removing the variable does not revoke persisted rights; while it remains configured, a subsequent startup re-adds a removed administrator membership. Resetting the database removes accounts, so a newly registered account needs a new configured UUID.

### Assign an administrator during development

`POST /api/dev/users/admin` accepts exactly one selector: `{ "username": "developer" }` or `{ "userId": "account-uuid" }`. It grants the existing account administrative membership immediately and idempotently, preserves other groups and returns `{ groupId, userId }` with `200`. Unknown accounts return `404`; missing, ambiguous, malformed or unexpected fields return `422`; persistence failures return `500`/`503`. It does not create accounts or require an existing administrator session. The `.dev.ts` route is development tooling and is excluded from production builds.

For example, with the ordinary development app running: `curl -X POST https://localhost:3000/api/dev/users/admin -H 'Content-Type: application/json' -d '{"username":"developer"}'`. No restart or env change is needed for this method. Refresh the page to update the header; server checks already recognize membership with the existing session cookie. The private env-based startup method remains available for production and development.

### Administrative routes and authorization

`/admin` resolves the supported locale and opens the localized `/admin/storage` section. The localized administrative root redirects to storage while retaining its query and subsection hash. The parent uses the same `UiSidebarLayout` as settings and profile, with Storage, Logs, Feedback and About the project sections, Uploads/Disk space subsection links and a child-page outlet. Desktop uses the sidebar; smaller screens use the shared navigation dropdown. Long sidebar headings wrap within the column. The header's general site actions include the `admin_panel_settings` link only for permitted groups; it is not an account-menu action. See [Administration](../administration/_.md) for operational documentation.

The page checks `GET /api/admin/access` before rendering protected content, including SSR cookie forwarding. An anonymous request returns `401` and enters the existing sign-in flow with a safe return URL; an authenticated account without a permitted group receives `403`. The shared error screen shows localized access-denied guidance and the existing home action. Successful checks return `204` with no body and `Cache-Control: private, no-store`. Retryable database errors remain `503`, other persistence failures `500`, rather than becoming false permission denials.

`ensureAdminAccess(userId)` reads current memberships from the database after `ensureAuth(event)`. Cookie groups and hidden links are never authorization evidence. Grants and revocation take effect on the next protected request with the same cookie. Session fetching refreshes public groups without rewriting the cookie; live cross-tab updates of the header are not provided. Each future administrative endpoint must call the server guards independently of page protection. Administrative navigation requests are session-owned, deadline-bounded and aborted when superseded; their temporary navigation hook is always removed.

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
  groups: string[];
}
```

The session and locale cookies use the `Secure` attribute in development, test and production. The session cookie also uses `HttpOnly`.

After successful registration or log-in, the endpoint replaces the session with this public representation and stores `sessionVersion` in the server-only `secure` session data. `nuxt-auth-utils` manages the sealed cookie using the session configuration in `nuxt.config.ts` and derives its sealing key from the private `runtimeConfig.appSecret`, configured through `NUXT_APP_SECRET`. See the [environment setup](../index.md#configure-the-environment) for development defaults and production secret requirements.

Protected endpoints read the session through `ensureAuth(event)`. The guard compares the private cookie version with the current database value and returns the authenticated user ID only when they match. Session fetching performs the same validation through the `nuxt-auth-utils` fetch hook. A missing user or mismatched version clears the cookie and returns `401 Unauthorized` to protected endpoints. The session-fetch hook converts that invalid-session result into a one-response `ended` signal after clearing the cookie, allowing the client to leave authenticated UI immediately; the signal is not persisted in session data. Retryable and fatal database errors do not destroy an otherwise valid session.

Both entry points use the same `RequestEvent` session-validation and invalidation chain. `ensureAuth` adapts the legacy endpoint event once through Nuxt's handler bridge; the session-fetch hook already receives the portable event. Clearing the sealed session and setting the short-lived `better-session-ended` cookie use that event's response, so both cookie changes reach the client. See [API architecture](../developerGuidelines/api/architecture.md#guards) for the boundary convention.

Starting logout immediately cancels active application requests, uploads and previews in the current tab while preserving the session DELETE itself. New requests stay blocked until cleanup and navigation finish, and cancellation shows no error notification. Successful logout clears private state and returns home. If session DELETE fails, the current session remains available and new requests are allowed again; interrupted uploads stay paused. Invalid-session termination uses the same cancellation boundary, clears local authentication even when session DELETE fails, and redirects to authorization. Later sign-in starts fresh request work; old responses and optimistic rollbacks cannot restore previous-account state. Client cancellation does not undo server mutations or stop downloads already handed to the browser.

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

The success response types live in [`shared/apiResponses/users/auth/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses/users/auth). Both responses contain only `id`, `username` and `groups`.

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

The application page also exposes **Theme color** ("Тематический цвет"). The dropdown trigger itself previews the resolved palette and shows the translated selection; there is no separate preview button. Its dropdown fits a six-column grid of all palette choices, including Neutral, with fixed spacing, followed by a Random checkbox. Narrow viewports use fewer columns when needed. Turning random off restores the last fixed palette chosen during the component lifetime, or neutral when none is available. Choosing a swatch leaves random mode. The selected swatch has a black checkmark in light mode or white in dark mode, on a compact surface-colored backing for legibility against every swatch color, and a pressed state; all options have translated accessible names and native keyboard activation, with visible focus. Palette choice buttons explicitly disable thematic coloring. Each swatch shows its default fill with a small on-fill-text-colored triangle at the bottom right. Its diagonal joins the midpoints of the right and bottom edges; these previews remain stable during enabled interactions instead of adopting the selected application color. Opening focuses the selected swatch or checked Random checkbox. Choosing a different palette or toggling Random closes the dropdown before saving through the shared settings store and optimistically updates the preview and thematic UI. The departing dropdown does not enter a loading state or disable/recolor its swatches and Random checkbox during the request. The trigger and save handler still block repeated changes while saving; the settings page retains its shared loading feedback. Completion returns focus to the trigger. Failure rolls back the preference, keeps the dropdown closed and uses the centralized request-error notification; the user can reopen it to retry. An initial load failure keeps neutral and disables editing until settings load successfully; the application preferences do not render local load-warning or retry banners.

A successfully saved theme preference is also applied in other open same-origin tabs of the same account without reloading the page. Each receiving tab reloads settings from the API after any local load/save finishes. Failed or unchanged selections do not propagate. In Random mode, tabs share the preference but retain their own document-local random colors. This live notification uses BroadcastChannel where supported; it does not push changes between devices.

Only `themePalette` is stored: `neutral` (default), a palette name, or `random`. Random mode excludes neutral, includes every colored palette, and uses one hydrated candidate per document; full reloads draw again with possible repeats, while navigation and switching away/back within the same document retain the candidate. SSR uses the saved preference before client rendering. Logout restores neutral. A general readonly thematic-color context supplies `UiButton`, `UiLinkButton`, `UiInput`, `UiTextArea`, `UiCheckbox`, `UiSelect`, `UiDropdown`, `UiTutorial`, `UiDivider` and `UiCustomScroll` controls through `useThematicPalette` (default `true`). Their shared resolver prefers the thematic palette over `palette` and preserves ordinary behavior without a provider. Dropdown adopts its panel border and internal scrollbar; its trigger and contents remain independently configured. The theme takes precedence over `palette` unless a control explicitly disables it. The username and password Save buttons in Account settings explicitly use the fixed `green` palette. Logout, account deletion and profile-row removal declare that exception; `UiConfirmDialog` fixes cancel to transparent neutral and ordinary confirmation to green, with red for dangerous confirmation. The chosen color is shared across sessions/devices through the preference, while each document independently resolves random mode. The log-in and registration username/password fields, password confirmation and submit buttons use the theme; embedded password-visibility buttons inherit the input palette. Anonymous visitors use neutral until authenticated settings are available.

The application page exposes **Uploads** with “Automatically expand the uploads panel when files are added or after a file finishes uploading” (“Автоматически разворачивать панель загрузок при добавлении файлов и после завершения загрузки файла”). The account preference `uploadsAutoExpandEnabled` defaults to `true` and uses the shared immediate-save, pending guard and rollback flow. When enabled, adding new files or successfully publishing any file expands the common panel; publishing means server confirmation rather than reaching 100% transferred bytes. When disabled, the panel remains under manual control. Changing the preference does not itself open or collapse the panel. Manual opening and collapsing remain available with either value; automatic expansion preserves focus and the current route. The preference persists across page reloads and later sessions/devices through account settings; it has no dedicated live synchronization between open tabs.

The notifications page separately controls successful-operation and informational toasts. `useToastsStore.show()` reads the current settings and returns `null` instead of enqueueing a disabled `success` or `info` toast. `warning` and `error` toasts are always enqueued, and individual callers cannot override this type-based policy. The page explains that invariant with a persistent informational alert. The user-settings store exposes one type-safe `update(key, value)` method and blocks other settings while its single optimistic PATCH is in flight; a failed request rolls the changed value back.

`acknowledgedSpaceCreationTutorial` separately records whether the user accepted, declined or manually started the space-creation tour. Its default is `false`; saving `true` suppresses automatic offers in the space creation dialog across sessions and devices while keeping manual restart available. It never acknowledges any space-type tutorial. See [Creation tutorial](./spaces/frontend.md#creation-tutorial).

`acknowledgedSpaceTutorials` records the space types for which the user has either accepted, declined or manually started the tutorial. It suppresses future automatic offers for that type across sessions and devices without disabling manual restart from the space menu. The client updates this key through the same generic settings method; tutorial-specific behavior does not live in the store.

`GET /api/users/me/settings` returns the complete public settings object. `PATCH /api/users/me/settings` accepts a non-empty strict partial settings object and returns the complete updated object. `themePalette` accepts the CSS-generated palette catalog plus `random`; unsupported names or values are rejected with `422`. Both endpoints require a valid session; invalid bodies return `422`, retryable database locks return `503`, and unexpected persistence failures return `500`.

The client handles an invalidated authenticated session centrally. `useSafeFetch` delegates authenticated `401` responses to `sessionLifecycle`, which deduplicates concurrent failures, clears session-dependent state, navigates to localized authorization, and shows one session-ended toast. A normal authentication failure does not enter this flow because the client was not authenticated before that request; an incorrect current password uses `403`.

### Date and time

The application page separates Animations, Date and time, Theme color and Uploads with dividers. Date/time controls use two columns from `48rem`: date format, time format and seconds on the left; first weekday, time zone and relative labels on the right. On narrower screens the columns stack. A live example shows the current display preferences. Relative-label help is part of the checkbox caption; timezone selection has no separate search input.

| Setting                | Accepted values                                                              | Default  |
| ---------------------- | ---------------------------------------------------------------------------- | -------- |
| `dateFormat`           | `locale`, `dd.MM.yyyy`, `dd/MM/yyyy`, `MM/dd/yyyy`, `yyyy-MM-dd`, `long`     | `locale` |
| `timeFormat`           | `locale`, `24h`, `12h`                                                       | `locale` |
| `timeSecondsEnabled`   | Boolean, independent of hour cycle                                           | `false`  |
| `relativeDatesEnabled` | Boolean                                                                      | `true`   |
| `timeZone`             | Supported named IANA timezone including `UTC`, or `null` for the device zone | `null`   |
| `weekStartsOn`         | `locale`, `monday`, `sunday`                                                 | `locale` |

The six keys always occur in full settings responses and are stored alongside the existing preferences in `user_settings`. Nullable text `timeZone` means device timezone; the other fields are non-null with the defaults above. Shared constants and `DateTimePreferencesSchema` own enum and timezone validation; unsupported values return `422`. A partial PATCH leaves omitted preferences unchanged. Settings persist across reloads and later sessions/devices; no new dedicated live cross-device or cross-tab synchronization is introduced. Existing theme invalidations can reload the full settings object.

Numeric date formats keep their order/separators when the interface language changes; locale and long formats follow the language. Timestamps keep UTC millisecond ISO storage and convert only for display. Regional timezone rules include daylight saving. Device timezone is resolved after mount and refreshed on window focus/visible-tab changes. Unsupported saved zones use a visible UTC fallback explanation without rewriting the preference. The timezone menu enumerates runtime-supported zones with an explicit UTC choice and a bounded fallback catalog for older runtimes.

DateTimeDisplay applies preferences to space creation/modification metadata and profile birth dates. Relative labels appear only when requested by the consumer and enabled by the preference. Today/yesterday and calendar age use the selected timezone, including completed month/year anniversaries clamped at month ends; future instants omit relative labels. The component refreshes relative text every minute while visible and on focus, then releases its listeners/timer on unmount. Timestamp output uses a hydration placeholder until client mount; calendar-only dates render immediately without timezone conversion. Timers, durations, sorting, technical timestamps and API/storage formats do not follow display settings.

The calendar's weekday labels remain visible. `weekStartsOn` changes their order, the date grid and Home/End independently of language. See the [DatePicker contract](https://github.com/hahavenn/better/blob/main/app/components/ui/DatePicker/readme.md) for input, keyboard, range, year-shortcut and nested-list behavior.

The task regenerated the sole initial migration. Existing databases do not acquire the new fields by replaying that migration; recreating a disposable database is separate from preserving an existing database's data. Production or development data must not be reset implicitly.

## Private profile

The localized `/profile` route is available only to its authenticated owner; anonymous access uses the same safe authorization return flow as settings. `UiSidebarLayout` provides the Profile navigation item with `account_circle` and the shared desktop sidebar/mobile dropdown behavior. The former Personal data tab is merged into this page. The red sign-out button uses `log_out` at every screen size and is separated from navigation by `UiDivider`: above the navigation on desktop, below it in the mobile/tablet dropdown. The mobile sign-out control is rendered only in the dropdown and is absent from desktop navigation markup during initial loading. Credential changes remain under `/settings/account`.

### Layout and identity

The section heading includes the session username, for example “Profile hahavenn”. The profile avatar is `16rem` (256px) square with a border and corners rounded to 20% of its side, with full name, birth date and gender to its right. Below `48rem`, those fields stack beneath the avatar. About follows this identity area, then email addresses, phone numbers and links, in that order. The application identifies users by username; full name remains private personal data. There is no username input or account-settings link in the profile form. Separate display names, custom icon selection, emoji decoration, public profiles and other-user contacts are outside this version.

### Profile photo

In edit mode, pressing the darkened avatar with a pencil opens a menu with **Take photo**, **Upload photo**, and **Delete photo** when a photo is present. Camera capture is offered only when the shared browser capability check supports photo capture; capability detection never requests permission. Capture uses the shared live-camera dialog, supports camera selection, requests no microphone and releases tracks on capture, cancellation, source changes, interruption or owner disposal. Late permission/encoding results cannot restore a closed editor or a previous session.

An upload or captured frame opens the existing editor directly in locked square crop mode. The shaded rounded-square preview uses the same 20% corner radius as the displayed avatar; dragging and zooming select the visible image area, while other editor tools remain available. Frame handles remain visible at image edges, and the shading follows direct manipulation without animation. Applying produces a static square PNG at most 1024 pixels per side, without upscaling smaller images or baking the mask into the pixels. Large originals have no arbitrary 20 MB selection gate; browser decoding/allocation limits still apply and failures preserve the draft. Only the finished square is retained, without the original or editor history.

Applying or deleting affects only the local profile draft until the common **Save** succeeds. **Cancel** restores the saved photo. Failed saves retain the prepared file for retry; unsaved photos never replace the header avatar. The reusable UserAvatar displays saved photos in the profile, header and mobile menu, with an account icon for absent/failed images. Header fallback icons inherit their control's thematic color; profile fallback icons keep their default foreground.

`GET /api/users/me/avatar` returns `{ avatar: metadata | null }`. Authenticated `GET` and `HEAD /api/users/me/avatar/:id` serve only the current owner's current immutable version, with private no-store headers; stale, removed and foreign versions return `404`. Raw PNG bytes live under a private namespace, not a public asset URL. See [Avatar storage](./files.md#profile-avatars) for byte limits, validation and cleanup.

### Fields and validation

The complete profile includes `avatar: { id, width, height, size } | null` and optional plain-text `about`, optional `fullname` as one field, `birthDate`, `gender`, and ordered `emails`, `phones` and `links` arrays. Email, phone and link sections have level-three headings. A list entry is `{ label: string | null, value: string }`; custom labels are optional. In view mode each entry is a “Custom label: value” line with a bold label and an underlined value link, or just its value when no label is set. Email links use `mailto:` and phone links use `tel:`. Web links preserve the entered value in storage, visible text and editor inputs, but derive their navigation destination: addresses without a protocol use `https://` (`lab4u.ru` opens `https://lab4u.ru`), protocol-relative addresses beginning with `//` use HTTPS, and values with an explicit protocol remain unchanged. A numeric host port is treated as part of a scheme-less address. Web links open in a new tab and set `rel="noopener noreferrer"`; there is no existence or format check. Entries with empty or whitespace-only values are omitted, including their labels and icons; an empty list shows the localized empty marker. During editing each entry has two inputs labeled Name and Email, Phone or Link according to its type, displayed side by side without visible entry numbering or a surrounding card border. Every email, phone and web-link row starts with a decorative mail, call or link icon respectively in both view and edit modes. During editing a trailing close icon removes the entry, and a compact Add button with a plus appears below the list. No email or phone verification, sign-in or recovery behavior is introduced. Missing scalar values are explicitly `null`; empty lists are `[]`. Response keys never disappear. Gender is `null`, `male` or `female`, shown as Not specified, Male or Female.

Birth dates use PostgreSQL `date` and the API's `YYYY-MM-DD` calendar format, independently of entity `createdAt`/`updatedAt` timestamps. The date must exist, be in the supported AD calendar and not be later than today's UTC date. View mode uses DateTimeDisplay with kind="date" and the account date format; timezone changes never move the calendar day. Editing uses the application DatePicker wrapper over the custom UiDatePicker calendar and masked manual entry. The accepted model remains canonical; unfinished/invalid text stays visible, participates in dirty tracking and blocks Save from sending the previous date. Filled invalid day/month/year fields report their own inline error immediately. Partial fields show no error. Cancel restores the saved date and text, and restoring the same accepted date clears stale form errors. The profile refreshes its UTC upper bound on focus, editing and saving. Selecting a date returns focus to the calendar button instead of opening the text keyboard.

Shared limits in `shared/constants/profile.ts` bound fullname to 200 characters, about to 2,000 and labels to 80. Each list allows up to 10 entries, in insertion order. Email, phone and link editors accept arbitrary strings without format, protocol or length checks and without a required-value error. Blank rows stay editable, but normalization discards entries with empty or whitespace-only values before persistence, even when a label is filled. Names, labels and retained values are trimmed when saved; empty fullname, about and labels become `null`. Existing empty entries are omitted from responses and view mode; the next complete-profile save removes them from storage. Full names have no username character restrictions or uniqueness requirement.

### Editing and failure behavior

The page starts in view mode. Full name, birth date and gender appear as “Field: value” text with bold field labels and a localized empty marker for missing values; entry lists use the custom-label/value text format described above. Empty lists show an empty-state message and add/delete controls appear only during editing. About is rendered as noninteractive plain text or the localized empty-field message. The common Edit button mounts the inputs/select without automatically focusing the name field and replaces About text with a multiline textarea. About stays in edit mode until the common Save succeeds or Cancel restores the saved values; Enter inserts a newline, and neither Escape nor leaving the field closes or saves it.

One Edit button with `edit` enables the profile controls and switches the header actions to transparent neutral Cancel with `close` and thematic Save with `check` (falling back to `forest` without a thematic provider). Cancel explicitly disables thematic coloring so it remains a secondary action for every theme color. At `48rem` and above, header actions occupy a reserved column at the top right; the username heading wraps within the remaining width without moving the buttons below it. Below `48rem`, the action group spans the full width beneath the heading: Edit fills the row, while Cancel and Save share it equally with a gap. Save validates and persists the complete profile in one request; invalid controls are highlighted with inline errors and the first invalid field receives focus, without a separate validation-summary warning. Cancel restores every field from the saved snapshot and returns About to text. Failed validation or persistence retains the draft and the open textarea for correction or retry; a failed save request shows the save-failure message.

`UiSidebarLayout` supplies the single content `UiContainer`. Profile requests register loading with that container through `useContainerLoading`, so saving shows the shared gradient outline and Save spinner, blocks the content and prevents duplicate writes. Initial reads are deduplicated per editor; disposal releases its loading operation and stale responses are ignored. A failed initial read offers retry and never exposes an editable empty replacement for unknown saved data.

A dirty profile asks before route departure or explicit sign-out from the profile/sidebar/mobile application menu. Stay keeps the draft; Leave without saving allows departure. Closing the dialog or pressing Escape stays. Refresh/tab closure uses the browser's native `beforeunload` warning, subject to its interaction requirements. Merely entering edit mode without changes does not warn. Hash-only movement retains the draft. Navigation is blocked during writes. Expired-session recovery bypasses the warning so authorization cannot be trapped by a draft; session reset clears editor coordination state.

### API and ownership

| Method and route              | Input                                       | Response                                                                          |
| ----------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /api/users/me/profile`   | None                                        | `avatar`, `about`, `birthDate`, `emails`, `fullname`, `gender`, `links`, `phones` |
| `PATCH /api/users/me/profile` | Complete fields and optional avatar command | Complete saved profile including nullable avatar metadata                         |

Both endpoints start with authentication and derive the owner from the session; callers cannot select another user. PATCH accepts all seven editable personal fields plus `avatarAction` (`keep`, `remove`, or `replace`; omission defaults to `keep`), using `null`/empty arrays to clear values. Missing or unknown fields return `422`; partial profile writes are not accepted. Successful operations return `200`; missing/invalid sessions return `401`, retryable persistence failures `503`, and unexpected failures `500`. The read-only `avatar` metadata object is not accepted in write bodies. JSON is sufficient for keep/remove; replacement uses multipart with exactly one JSON `profile` field and one prepared `avatar` PNG. Invalid bodies or pixels return `422`, oversized prepared files return `413`, unsupported request media types return `415`. All editable fields and avatar metadata are persisted atomically by one repository upsert. A field-only save never overwrites an avatar that changed concurrently. The last successful save wins across tabs; there is no cross-tab conflict editor. The separate personal-data route and API are removed.

`shared/schemas/users/profile/` and `shared/validators/profile/` own validation; `server/services/userProfiles/` owns the complete projection and safe empty defaults; `server/repositories/userProfiles/` owns persistence. `user_profiles` is a one-to-one row keyed by `userId` with explicit `ON DELETE CASCADE`. It is created atomically on the first save; users without a row receive complete empty defaults. Account deletion removes the profile with the user. Entity timestamps use the shared millisecond UTC type and are not exposed in the profile DTO. The avatar column is nullable JSONB in the sole initial migration, regenerated for this unpublished schema. Replaying an edited migration does not update an existing database; follow the database migration workflow for environments whose data must be preserved.

The shell uses the session username directly and reads only saved avatar metadata through `app/stores/profile/avatar.ts`. Its deduplicated metadata read forwards the SSR cookie; save acceptance and session reset abort and invalidate older reads. The full profile is not loaded for header presentation. The complete profile draft stays local to its editor. `app/stores/profile/draft.ts` shares only dirty/pending/confirmation flags; ownership tokens prevent outgoing editors from clearing newer flags. Profile action-log targets contain semantic actions only, never field values or personal data.

### Verification

The registered `profile` domain covers profile validation, persistence, private API access, complete-profile editing and presentation. Unit tests cover normalization, error mapping, draft ownership and stale-response guards; API tests cover stored values, owner isolation and account-deletion cascade. Nuxt tests cover view/edit controls, About's shared edit lifecycle, validation, focus, navigation confirmation and sign-out. Playwright scenarios cover the complete save/reload and failure/retry flows, authorization return, dirty navigation/sign-out and responsive layout in light/dark desktop, tablet and mobile projects. Visual baselines cover the populated profile in view and edit modes in all six projects. Use the native domain filters described in [Selecting a domain](../testing/_.md#selecting-a-domain); authentication/settings intersections retain their corresponding tags.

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
