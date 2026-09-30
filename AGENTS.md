# AGENTS.md

Guidelines for AI coding agents working in this repository.

## Project Overview

**Better** — full-stack web app built with:

- **Nuxt 4** (Vue 3) + **Nitro** server
- **Drizzle ORM** + SQLite (`@libsql/client`)
- **Pinia**, **@vueuse/core**, **@nuxtjs/i18n**, **nuxt-auth-utils**
- **Zod** for validation
- **Biome** for lint/format, **Vitest** for tests, **VitePress** for docs

## Commands

> [!IMPORTANT]
> Agents have **no terminal access** in this project. The user is solely responsible for running commands (dev, build, tests, lint/format). Do not attempt to execute commands — provide them for the user to run instead.

```bash
npm run dev                  # start dev server (also runs docs on :3001 and generators)
npm run build                # production build
npm run test                 # run all vitest projects
npm run test:project:api     # run only "api" test project
npm run test:project:unit    # run only "unit" test project
npm run test:debug           # run tests without timeout
npm run biome                # check & fix lint/format (max 5 diagnostics shown)
npm run biome:full           # check & fix lint/format (full diagnostics shown)
npm run biome:staged         # check & fix only staged files (max 5 diagnostics shown)
npm run scripts:dev:db:init  # recreate dev SQLite db (drizzle-kit push)
```

Project docs (run with `npm run dev`) are available at `http://localhost:3001/docs/`.

## Project Structure

- `app/` — frontend: `components/`, `pages/`, `composables/`, `stores/`, `constants/`, `utils/`, `assets/`
- `server/` — Nitro backend: `api/`, `guards/`, `services/`, `repositories/`, `db/` (Drizzle schemas in `db/schemas/`), `constants/`, `types/`, `utils/`
- `shared/` — code shared between client and server: `schemas/` (Zod), `validators/`, `types/`, `constants/`, `helpers/`, `apiResponses/`
- `tests/` — Vitest tests (see Testing section)
- `scripts/` — dev/generator scripts
- `docs/` — VitePress documentation
- `i18n/` — locale files (`en.json` is the default/fallback locale). New UI strings must be added to **every** locale file in this folder, not just `en`
- The list of supported locales is defined by `i18n.locales` in `nuxt.config.ts` — it is the single source of truth. Every locale from that list must be covered everywhere: a messages file in `i18n/locales/` per locale, and every per-type `<component>.locales.json` file must declare strings for every locale from the list. When adding a new locale, update `nuxt.config.ts` and translate the strings in all of these places in the same task
- Per-type workspace UI strings (content of a specific workspace type, its settings UI, type names in per-type components, etc.) live in dedicated `<component>.locales.json` files next to the per-type components — never inline in the components and never in the global `i18n/` locale files. Each component connects its file via an `<i18n lang="json" src="./<component>.locales.json"></i18n>` block and reads it with `useI18n({ useScope: "local" })`. The workspace type owns its UI, including its localization; global files hold only strings shared across workspace types or unrelated to types (e.g. `content/notes/index.locales.json` declares `list_title` for the notes list)

### app/assets/ (global CSS & design tokens)

- `app/assets/main.css` — single entry point, registered in `nuxt.config.ts` (`css: ["~/assets/main.css"]`). It `@import`s all token files (`transitions/index.css`, `sizes/index.css`, `colors/_.css`, `text/index.css`) and holds global styles: base typography (font size/line-height driven by `--fs`), root layout for `#__better` (the root id set via `nuxt.config.ts` `app.rootAttrs`), the `.a11y_visible` utility (element visible only in a11y tree), and z-index / header-size variables.
- `app/assets/colors/` — color tokens, each defined with light values and overridden inside `@media (prefers-color-scheme: dark)` (dark mode relies on `prefers-color-scheme`, not a manual class):
  - `colors/_.css` — entry point of the folder, imports `palettes.css`, `status.css` and `toast.css`
  - `colors/palettes.css` — palettes named `--plt-<palette>-<role>-<state>`: palettes are `red`, `vermilion`, `orange`, `amber`, `yellow`, `chartreuse`, `green`, `lime`, `cyan`, `azure`, `blue`, `indigo`, `violet`, `magenta`, `neutral`; roles are `border`, `bg`, `text`, `icon`; states are `default`, `hover`, `active`, `focus`, `disabled` (e.g. `--plt-neutral-bg-hover`). `--plt-<palette>-icon-default` references the palette's `text-default`
  - `colors/status.css` — semantic status colors `--status-error`, `--status-warning`, `--status-success`
  - `colors/toast.css` — toast notification backgrounds `--toast-<type>-bg` (`success`, `info`, `warning`, `error`), with dark-scheme overrides
- `app/assets/sizes/` — spacing scale `--s-<n>` (rem values with px equivalents as comments, e.g. `--s-8: 1rem`), plus `outline.css` (`--outline-1`) and `borderRadius.css` (`--br-1`)
- `app/assets/text/` — typography: heading sizes (h1–h6, `--fs` per level with narrow-screen media queries), `.text_small`, `.text_link`
- `app/assets/transitions/` — transition tokens (e.g. `--transition__0`)
- `app/assets/loading/` — shared loading outline: the `.loading_outline` class (a moving gradient ring drawn by a masked pseudo-element, plus `cursor: wait`), the 12 `.loading_gradient-<n>` color-pair modifiers and the `@property --loader-angle` / `@keyframes` they animate. Used by both `UiContainer` and `UiInput`; the variant numbers are mirrored by `LOADING_GRADIENT_TYPES` in `app/constants/loading/gradientTypes.ts`

Always reuse the existing CSS variables/tokens instead of hardcoding color, size or transition values.

### app/components/workspaces/content/ (type-specific workspace content)

- `content/_.ts` — registry mapping workspace type to its content component (the same pattern as `app/components/workspaces/settings/_.ts` for settings UI). `ActiveWorkspace.vue` renders the mapped component via `<component :is>` after the base fields (name, description, delete button); a type without an entry renders nothing
- `content/<type>/` — per-type content: `index.vue` is the content component for a workspace type (e.g. `notes/index.vue`). It loads the full workspace via `workspacesStore.getFull` on mount and on active workspace id change, computes type-specific derived values (e.g. progress over completable note values) and provides a `refresh` function to its children via injection keys from `provideInject.ts`; siblings are the per-type building blocks (e.g. `notes/Note.vue` — note card with a values accordion and a value-adding form, `notes/NoteValue.vue` — a single note value rendered as a checkbox or plain text depending on `canBeComplete`) and state composables shared with the type's other components (e.g. `notes/state.ts` — `useNotesContentState`, the "add note" mode shared between the content list and the type's controls button)

### app/components/workspaces/controls/ (type-specific workspace controls)

- `controls/_.ts` — registry mapping workspace type to its controls component (rendered in the workspace header next to the delete button; the same registry pattern as `content/_.ts` and `settings/_.ts`). A type without controls has no entry — `ActiveWorkspace.vue` renders nothing via `<component :is>`
- `controls/<type>/index.vue` — per-type controls component (e.g. `notes/index.vue` — the "Add note" button toggling the shared content state from `content/<type>/state.ts`)

### app/components/workspaces/more/ (type-specific "more" dropdown options)

- `more/_.ts` — registry mapping workspace type to its options component rendered inside the common "more" dropdown in `ActiveWorkspace.vue` (the same registry pattern as `content/_.ts` and `settings/_.ts`). A type without options has no entry — the dropdown renders nothing via `<component :is>`; the dropdown itself is always shown (functionality is filled per-type over time)
- `more/<type>/index.vue` — per-type options component (e.g. `notes/index.vue` — the "Progress bar" checkbox toggling the type's settings via the workspaces PATCH endpoint)

When adding any new folder that groups related functionality — whether in `app/`, `server/`, `shared/` or elsewhere — update this section (and `docs/src/projectStructure/` docs) accordingly.

## Architecture Rules

- API endpoint flow: `server/api/` → validators (from `shared/validators/`) → guards (`server/guards/`) → services (`server/services/`) → repositories (`server/repositories/`) → db. Repositories are the only place touching the database directly.
- Layer dependencies are strictly one-way: a repository never imports a service (or anything from a higher layer) — `noImportCycles` enforces this. When a repository must run higher-layer work inside its transaction (type-specific preparation, creating related entities through their services, etc.), it accepts an optional `run<Something>Transaction` callback and the service builds and passes it. Type registries that need service logic live in `server/services/`, not `server/repositories/`.
- Zod schemas live in `shared/schemas/`, thin wrappers using them live in `shared/validators/`.
- API response shapes are described in `shared/apiResponses/`.
- No key flickering: an object property that can be absent for *some* entities of a type but present for others is never optional or conditionally absent — it is always present, `null` when there is nothing to put in it. Declare the property as `z.null()` in the per-entity/per-type schemas (types with a value override it with the real schema, types without declare `z.null()` themselves). Example: workspace settings always travel under the `settings` key of full workspace objects — an object of the type's settings for types that have them, `null` for types without.
- Every endpoint defines OpenAPI metadata via `defineRouteMeta({ openAPI: { ... } })` — description, summary, tags, request/response examples, status codes (see any file in `server/api/` for the pattern).
- Protected endpoints start with `ensureAuth(event)` from `server/guards/` (returns `userId` or throws 401); ownership checks use guards like `ensureUserOwnWorkspace` (throws 404).

### Where to put types

- `server/types/` — types used **only on the server**: they reference server-side types/values, or describe entities used in server code.
- `shared/types/` — types usable on **both client and server**: server response bodies, business entities shared across the stack, or types derived from Zod schemas (e.g. an entity from `server/db/schemas/` re-declared as a Zod schema, with the type built via `z.output`).

When a type is needed by the client in any way, it belongs in `shared/types/` — not `server/types/`.

## Frontend API requests

- On the frontend, all requests to the API use `safeFetch` (`app/utils/fetch/safeFetch.js`, imported as `~/utils/fetch/safeFetch.js`) — never `$fetch` directly.
- `safeFetch` is a wrapper around `$fetch` that **never throws** on error responses and automatically retries the request (up to 3 times) when the server responds with 503.
- It returns a result object instead of throwing:
  - success — `{ ok: true, data }` where `data` is the response body (`undefined` by default for endpoints that return no body, e.g. 204 — pass the expected type explicitly via `safeFetch<SomeResponse>(...)`)
  - failure — `{ ok: false, error: { code, message } }` where `code` is a numeric HTTP status (`0` when unavailable, e.g. network failure) and `message` is `null` when the error has no meaningful message
- Handle both branches explicitly (`if (result.ok) { ... } else { ... }`) instead of wrapping calls in `try`/`catch`.
- A control that triggers an API request and stays on screen while it runs must report the in-flight state: a `UiButton` (or a component wrapping it) rendering the request switches to `isLoading` — spinner, native `disabled`, `wait` cursor, `aria-busy` (see `app/components/ui/Button/readme.md`) — and its handler exits early while a request is already in flight, so a repeated click cannot start a second one. The exception is requests the user does not wait for (debounced autosave, background refetch), where a loader would only flicker
- A request that updates a whole region (workspace area, list, panel) must not be tracked with a local `isLoading` flag in the component — mark the nearest `UiContainer` through `useContainerLoading` (`app/composables/useContainerLoading.ts`), whose gradient outline shows that the region is being updated. Register the operation with `track` (released in `finally`) or manually with `start`; operations are counted, so overlapping requests keep the outline until the last one finishes. The default `blocking: true` also blocks the region content (`inert`, `wait` cursor); pass `blocking: false` for background requests the user does not wait for (see `app/components/ui/Container/readme.md`)

## Frontend navigation

- A control that starts a navigation (`navigateTo`, a redirect after a request, e.g. logout) must report the in-flight state while the transition is being resolved — a `UiButton` (or a component wrapping it) switches to `isLoading`; a non-button control (e.g. `UiSwitcherSlash`) is blocked via its `disabled` prop. The transition is not instant, so without the flag the control looks unresponsive and a repeated click can start the navigation twice
- The handler exits early while a navigation is already in flight. The flag is **not** reset on success: the page is left right after, and the control unmounts (a request that ends with a navigation keeps the same flag through the redirect — no separate flag is needed)

## Imports

- Auto-imports are **disabled** (`imports.autoImport: false`) — always write explicit imports.
- No barrel files / re-export-all (`noBarrelFile`, `noReExportAll` lint rules).
- Prefer alias paths over relative ones: resolve imports through aliases (`~~/`, `#imports`) whenever possible; fall back to a relative import only when an alias is not applicable (e.g. a sibling file in the same folder). Relative imports use the `.js` extension: `from "./__create.js"` — not `from "./__create"`.
- Use the `~~/` alias for cross-root imports (e.g. `~~/shared/constants/...`) and `#imports` for Nuxt auto-import helpers (`defineEventHandler`, `readBody`, `createError`, etc.).
- Files in `server/db/schemas/` use **only relative paths** for all non-library imports — including references between schema files themselves (e.g. `./users.js`, not `~~/server/db/schemas/users.js`). The file extension is **always required** there (e.g. `../../../shared/constants/.../index.js`, `./workspaces.js`) — not just for relative imports, but for every non-library import in schema files.

## Code Style

Formatting/linting is enforced by **Biome** (`biome.json`) — it is the single source of truth for style rules. The user runs `npm run biome` / `npm run biome:staged` themselves and will provide lint/format errors for agents to fix.

Code comments are written in **English** (regardless of the conversation language).

### Components

- Vue components (`.vue` files) must not export anything — no exported types, constants or functions
- A component's own types (its props, emit payloads, unions used by them, the provide/inject contract) live in a `types.ts` file next to the component — e.g. `app/components/ui/Button/types.ts` declares `UiButtonProps`, which both `UiButton.vue` and its `provideInject.ts` import from `./types`. Name them after the component: `UiButtonProps`, `UiDialogRole`, `UiContainerLoading`
- Such a `types.ts` is the home of *that* component's types, and other components may import from it (e.g. `UiSelectOption` from `app/components/ui/Select/types.ts` is used by `WorkspacesTabList.vue`). A type not owned by a single component — shared across several of them, or needed on both client and server — belongs in `app/types/` (frontend) or `shared/types/` (both client and server) instead
- Trivial types not referenced outside the component (e.g. a union used only in a local `defineProps` / `defineEmits`) may be declared inline directly in it

### JSDoc

- JSDoc comments must use proper JSDoc tags (`@description`, `@param`, `@return`, `@template`, etc.) instead of plain unstructured text — e.g. `@description` for the body, `@param <name> - <description>` per parameter, `@return` for the return value, `@template <Name> - <description>` per generic parameter
- The short summary sentence stays above the tags; everything else goes under the corresponding tag

### Timestamps

- Entity timestamps (`createdAt` / `updatedAt`) are always ISO strings in the exact `new Date().toISOString()` format — `YYYY-MM-DDTHH:mm:ss.SSSZ`, always with milliseconds, always UTC (`Z`). No offset forms, no second-precision strings
- Zod schemas must declare them via `z.iso.datetime({ precision: 3 }, ...)` — never without `precision: 3`
- For format checks in tests use the shared constants from `shared/constants/regexes.ts` (`ISO_DATETIME_REGEX`, `UUID_V4_REGEX`) — do not declare local regex literals for these formats

### Entity key ordering

Keys of entity objects (Drizzle table columns in `server/db/schemas/`, Zod schemas in `shared/schemas/`, entity maps/types) are grouped by meaning in this order:

1. **Identity** — `id` (and other unique identifiers)
2. **Content** — `name`, `description`, `value`, `type` (what the entity *is*)
3. **State / display** — `complete`, `canBeComplete`, `progressBar`, and similar flags
4. **Relations** — foreign keys (`userId`, `workspaceId`, `noteId`, ...) and ordering references (`afterId`)
5. **Timestamps** — `createdAt`, `updatedAt` (in this order)

Rules:

- Keys of the same group go consecutively, one under another with no blank lines between them
- A blank line separates each group from the next
- Keys inside a group keep alphabetical order
- JSDoc comments move together with their keys
- Derived schemas (`toCreate`, `toUpdate`, `pick`/`omit`/spread wrappers) don't need manual sorting — they inherit key order from the base schema

### Naming

- Files/folders: `camelCase`
- Module-private helpers (not part of the public module surface) are prefixed with `__` (e.g. `server/repositories/notes/__create.ts`, `tests/helpers/notes/__create.ts`) — follow this pattern
- A single `_` prefix in entity folders denotes the entity's internal description (e.g. `shared/schemas/workspaces/_.ts` — the base workspace schema, `shared/schemas/workspaces/_id.ts` — its id schema); core/private functionality inside those folders uses the double `__` prefix (e.g. `shared/schemas/workspaces/__fullMap.ts`, `__toCreateMap.ts`)
- Exported functions are as a rule anonymous and exported via `export default` — their name comes from the file name
- Constants are named in `SNAKE_UPPER_CASE`

### Reactivity

- Use `shallowRef` instead of `ref` whenever deep reactivity tracking of the value's nested properties is not needed (primitives, objects that are replaced wholesale, DOM elements, etc.); use `ref` only when nested reactive mutation tracking is actually required

### State management (Pinia vs composables)

- Shared app state lives in Pinia stores (`app/stores/<domain>/`) — never in module-level variables of composables (such state leaks between SSR requests and is invisible to devtools)
- Composables (`app/composables/`) must be stateless selectors/helpers: they may compute derived values from stores (e.g. `useActiveWorkspace` joins the active id from `useActiveWorkspaceStore` with the workspaces list from the workspaces store) but must not own state
- Stores within one domain folder must not import each other in a way that creates cycles: a sub-store (e.g. `active.ts`) holds only its own state; cross-store composition happens in the parent store (`index.ts`) or in a composable — `noImportCycles` enforces this

### VueUse in components

- When working on Vue components, prefer VueUse composables (available via `#imports`, e.g. `useFocus`, `useEventListener`, `onClickOutside`) over hand-written logic for common UI tasks — event listeners, focus handling, click outside detection, element size observation, etc. Check if a composable already exists before implementing the behavior manually

### Accessibility (a11y)

All components and HTML markup must be built with accessibility in mind:

- **Semantic markup first** — use semantic HTML elements (`button` for actions, `a href` for navigation, `label` for inputs, native headings, lists, etc.) instead of generic `div`/`span` with click handlers. Never use clickable non-interactive elements without an explicit interactive role and keyboard support
- **Keyboard support** — every interactive element must be operable with the keyboard alone: focusable, reachable via `Tab`, activatable via `Enter`/`Space` (native semantics give this for free when the right element is used). Custom widgets (accordions, menus, tabs) must implement the corresponding ARIA keyboard patterns
- **Focus visibility & management** — never remove focus outlines without a replacement; use `--outline-1` for custom focus styles. When moving or removing focusable elements (modals, dynamically rendered lists), manage focus explicitly (focus trap in dialogs, focus restore on close — already provided by `UiDialog`)
- **ARIA attributes** — add `aria-*` / `role` only where native semantics are insufficient; prefer fixing the markup over adding ARIA. Dynamic regions reflecting state (e.g. validation errors, loading) must announce it via appropriate attributes (`aria-invalid`, `aria-describedby`, `aria-live`, etc.)
- **Accessible names** — every interactive element must have an accessible name: visible text, `aria-label`, or `aria-labelledby`. Icon-only controls must always carry a label. When the label must be invisible, use the `.a11y_visible` utility (element visible only in the a11y tree) from `app/assets/main.css`
- **Forms** — every input is associated with a `label`; errors are linked to their inputs via `aria-describedby` and marked with `aria-invalid`
- **Contrast & reduced motion** — never hardcode colors; use the existing palette tokens (`--plt-*`, `--status-*`), which already account for light/dark schemes. Respect `prefers-reduced-motion` when adding non-token animations/transitions

### Dialogs (user interaction)

- To interact with the user through a modal (confirmations, destructive actions, alerts, forms in a modal), use the existing ui components instead of hand-written overlays or `window.confirm`:
  - `app/components/ui/Dialog/UiDialog.vue` — modal primitive: `v-model`, `Teleport` to `body`, `role` (`dialog` / `alertdialog`), `Esc` and overlay click to close, focus trap, focus restore on close. The content is provided via the default slot; `aria-labelledby` / `aria-describedby` are wired through the ids provided by the component (`UiDialogTitleIdKey` / `UiDialogDescriptionIdKey` from `app/components/ui/Dialog/provideInject.ts`)
  - `app/components/ui/ConfirmDialog/UiConfirmDialog.vue` — wrapper over `UiDialog` for confirmations: `title`, `description`, `confirmLabel`, `cancelLabel`, `danger` (red palette for destructive actions). Emits `confirm` (the dialog stays open — close it via the model after the action finishes) and `cancel`
- Use `UiConfirmDialog` for destructive / irreversible actions so the user explicitly confirms them

### Toasts (notifications)

- Toast state lives in the Pinia store `app/stores/toasts/` (`useToastsStore`): it holds the queue, generates ids and resolves the default `duration` (5000 ms). Show and dismiss toasts through the stateless `useToast` composable (`app/composables/useToast.ts`) — never keep toast state in a component or composable
- `UiToastHost` (`app/components/ui/Toast/UiToastHost.vue`) is mounted once in `app/app.vue`; it renders at most **3** toasts at a time (the rest wait in the store queue), teleports to `body`, positions itself bottom-right on desktop and bottom-center on mobile/tablet, and animates enter/leave/move
- `UiToast` (`app/components/ui/Toast/UiToast.vue`) is the toast card: a solid background per type (its own `--toast-<type>-bg` colors), neutral-palette icon and text, a leading type icon, title + description and an icon-only `close` button. It auto-dismisses after its `duration` and pauses the countdown on hover/focus (resuming from the remaining time)
- Toast types are `success` | `info` | `warning` | `error`; the type picks the background (`--toast-<type>-bg`), the icon and the ARIA role (`alert` for errors, `status` otherwise). The title falls back to the global `toasts.<type>` locale key, the close button is labelled with `toasts.close`
- The toast layer uses `--z-toast` (above `--z-dialog`) and the `--transition__toast` token; the animation is disabled under `prefers-reduced-motion: reduce`

## Testing

- Tests live in `tests/` and are split into Vitest projects (`vitest.config.ts`):
  - `unit` / `e2e` → `tests/{e2e,unit}/*.test.ts` and `tests/unit/**/*.test.ts` (node env; the `unit` project also defines `~~/` and `#imports` aliases)
  - `nuxt` → `tests/nuxt/` (nuxt env)
  - `api` → `tests/api/**/*.test.ts` (node env, boots the dev server via `tests/setup/api.ts`, `fileParallelism: false`)
- API tests mirror the `server/api/` structure (e.g. `tests/api/workspaces/notes/create.test.ts`)
- Inside an API test file, tests are grouped into nested `describe` blocks by test type within the top-level endpoint `describe` (files with a single test are not grouped):
  - `<field>` — one group per entity field the file's tests focus on (e.g. `name`, `description`, `type`, `afterId`, `complete`, `values`, `settings`-specific fields like `progressBar`), with tests placed consecutively inside their group
  - `createdAt & updatedAt` — both timestamps together (they share tests: `updatedAt` without `createdAt`, `set updatedAt to createdAt`, timestamp cascades, forbidden `createdAt` in patch, ordering by `createdAt`)
  - `auth` — 401 without authorization, 403, access to another user's entity (another user's workspace / note from another workspace)
  - `combined` — tests verifying an interaction of several fields at once (except timestamps), e.g. "update with all allowed properties", "with null optional properties"
  - `other` — everything else: happy paths without a field focus, body shape (not array, no body, empty body), unexpected property, route param validation, not found
  - Group order: field groups in the entity's key order (identity → content → state → relations, `createdAt & updatedAt` last among field groups), then `auth`, `combined`, `other`. Only groups that have tests are created — no empty `describe` blocks
  - `beforeAll` hooks and shared variables stay at the top-level `describe`; tests are independent (the db is reset between tests), so moving them between groups is safe
- Each entity has helpers in `tests/helpers/<entity>/` (e.g. `__create.ts`, `__getById.ts`, `__expectToMatch.ts`) — the exact set varies per entity. Reuse existing helpers instead of writing raw queries/fetches; don't assume a helper exists — check the entity's folder first, and don't create new helpers unless actually needed
- Helpers may be used for the functionality a test verifies with **valid data** (e.g. a creation test may use `WorkspacesHelper.create`). Invalid / error cases must be hardcoded against the raw endpoint instead — helpers accept only valid typed data and throw on non-2xx responses, so they cannot express them. Helpers for test data preparation (`createBaseData`) and result verification (`expectToMatch`, `getByIdFromDb`) are always allowed and encouraged
- DB is reset between tests via `tests/helpers/db/__reset.ts` (`DB_FILE_NAME=file:dev.db`)
- No test may be skipped or run in isolation (`.skip`, `.only`, `it.skipIf`, `describe.only`, focused tests, etc.) — enforced by lint rules (`noSkippedTests`, `noFocusedTests`)
- Unit tests must not touch real external systems (filesystem, network, db, etc.) — such operations are mocked via `vi.mock` (e.g. `node:fs/promises` in generator tests so nothing is written to disk; the db is covered by dedicated mocks, see below)
- Unit tests are not limited to server code — files from `shared/` and `app/` can be covered as well. They live in `tests/unit/`, grouped by the layer they test: server layers use `tests/unit/guards/` (one file per guard), `tests/unit/repositories/<entity>/`, `tests/unit/services/<entity>/` and `tests/unit/utils/` (one file per util); other code mirrors the source structure in its own folder (e.g. `shared/validators/<entity>/x.ts` → `tests/unit/validators/<entity>/x.test.ts` — one file per validator method, tested via the entity's validator object; `shared/utils/x.ts` → `tests/unit/utils/x.test.ts` if it doesn't collide with a server layer, otherwise a dedicated subfolder; `shared/helpers/<entity>/x.ts` → `tests/unit/helpers/<entity>/x.test.ts`; `scripts/generators/x.ts` → `tests/unit/generators/x.test.ts` — one file per generator). Note: `tests/unit/helpers/` contains tests for `shared/helpers/` and is not related to `tests/helpers/` (helpers for the tests themselves). The orchestrator `scripts/generators/_.ts` is not covered by unit tests (it runs all generators via top-level `await` and dynamic imports at module import time — mocking them in isolation is not possible)
- Unit tests for repositories live in `tests/unit/repositories/<entity>/` and are written **only** for situations that cannot be reproduced through e2e/api tests — e.g. `fatal` and `retry` error mapping (SQLite errors like `SQLITE_BUSY`, non-SQLite failures). Such tests must cover **only** those error cases: do not test the success path (it is already covered by e2e/api tests). Example: `tests/unit/repositories/workspaces/create.test.ts`
- Unit tests for services live in `tests/unit/services/<entity>/` and mirror the `server/services/<entity>/` structure (e.g. `tests/unit/services/notes/prepareToCreate.test.ts` for `server/services/notes/__prepareToCreate.ts`). Every service method must be covered, including pure pass-through delegation to a repository (assert exact call arguments and result/error pass-through)
- Service unit tests mock repositories and sibling services via `vi.mock("~~/server/...")` with mocks declared in `vi.hoisted` — do **not** import the mocked modules into the test file (mocking works by path, unused imports fail lint). Mocked `#imports` functions (`hashPassword`, `verifyPassword`, etc.) are mocked per test file via `vi.mock("#imports")`; do not import `tests/helpers/repositories/__mockImports.js` in service tests (it mocks the db, which services never touch directly)
- When a service conditionally passes an argument to a repository (e.g. `getById` with optional `toReturn`) vs always passes it (e.g. `getWithFilters` forwards `filters` even as `undefined`), assert `toHaveBeenCalledWith` accordingly — check the service source before writing the assertion
- Test coverage follows the code: every new function/method in an already covered (or to-be-covered) area — a repository or service method, a guard, a validator, a util, a `shared/`/`app/` helper, a generator — must get a unit test in the same task, placed according to the rules above. This applies both to entities already covered by tests and to those that will be covered going forward
- When a task touches a service or repository file, also check that its unit tests (and related e2e/api tests, if affected) stay up to date — update them in the same task if behavior, signature or errors change
- The `#imports` (Nuxt auto-imports) alias is unavailable in the node test environment. In the `unit` project it is aliased to `tests/helpers/imports/__alias.ts` (empty resolution stub — in unit tests the module is fully replaced via `vi.mock`)
- Repository unit tests use shared mocks from `tests/helpers/repositories/`:
  - importing `__mockImports.js` registers both `vi.mock("#imports")` (real `isSQLiteError`, mocked `logger` → `loggerMock`, identity `withDbRetry` — otherwise `SQLITE_BUSY` tests would wait ~3s for real retry backoff) and `vi.mock("~~/server/db/index.js")` (`dbMock` with `select` / `update` / `delete` / `transaction`; each test configures only the methods it needs)
  - `__createSQLiteError.js` builds errors shaped like SQLite errors (`cause: { code, rawCode, name }`) as expected by `isSQLiteError`
- When mocking drizzle query builders, return real `Promise`s from chain methods (e.g. `where: () => Promise.reject(...)`), never hand-written thenable objects with a `then` property — they are forbidden by `noThenProperty` and break call sites like `.then((r) => r[0])`

## Verification

- After every completed task (not only test-related ones), remind the user to run `npm run biome` and `npm run test` — agents have no terminal access, so the user runs these commands and provides their output; fix any reported failures

## Important Restrictions

- **Do not install new dependencies** without explicit user confirmation.
- Do not modify `.env*`, `dev.db`, or any files ignored by `.gitignore`.
- Do not run `git commit` / `git push` or other git mutations unless explicitly asked.
- Make minimal changes; follow existing code style and patterns in neighboring files.
- Do not disable lint rules or tsconfig strictness to make code pass — fix the code instead.
- When creating files, do not print their contents in the chat — write them to the file system and summarize what was added and why, not the code itself.
- When a file needs multiple changes, apply all of them in a single edit instead of several consecutive ones.
