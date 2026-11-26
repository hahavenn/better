# How to add a new space type

A space type is a vertical feature package that supplies the schemas, persistence adapters, services, API, UI, localization, tests, and documentation needed to turn the common space container into a concrete feature. This guide is the single implementation checklist for adding one. The current [`notes`](../entities/spaces/notes/_.md) type is the reference implementation because it uses every major extension point.

[[toc]]

## 1. Define the contract before writing code

Decide which data belongs to the common space and which data the type owns. The common space already supplies `id`, `type`, `name`, `description`, `baseSettings`, `userId`, `createdAt`, and `updatedAt`; do not duplicate these fields in type-owned tables or UI. A full space adds the type-owned `settings` and `values` keys.

Answer these questions first:

- What literal identifier will represent the type?
- Does the type have persisted settings? If not, its full and creation contracts still contain `settings: null`.
- What does the root `values` collection contain? If there are no values, the schemas still declare a coherent empty or null contract rather than omitting the key.
- Which child entities, relations, ordering rules, and timestamps are required?
- Does the type support initial values, duplication, main content, header controls, more-menu options, a creation settings form, and a dedicated icon?
- Which child operations need API endpoints?
- Which state is server-owned, shared client UI state, or descendant-only component context?

The core code dispatches through maps keyed by `SpaceType`; it must not switch on fields owned by an individual type. An unsupported optional capability is expressed through the contract: use `null` for a stable entity key, an empty collection when that is the declared value shape, or omit an entry from a `Partial<Record<SpaceType, ...>>` capability registry.

### 1.1. Preserve the ownership boundary

The common space layer owns the stable envelope, cross-type lifecycle and generic contracts. It may carry `settings` and `values` as opaque discriminated data, validate them through a registered schema, and dispatch them to an adapter selected by `SpaceType`. Carrying or forwarding the complete type-specific value is not the same as owning its internal shape: common code must not construct it, inspect its fields, normalize it, enforce its business invariants or mutate it directly.

Concrete types own those operations in their schemas, services, repositories, frontend components, state, helpers, tests and documentation. When a capability applies to multiple types, define a generic adapter contract in the layer that invokes it, implement the adapter in each applicable type area, and keep the common registry limited to `type → implementation` wiring. A composition root may import concrete implementations for registration, but it must not contain their preparation or business logic and must not replace dispatch with `if`, `switch` or another direct branch on a concrete type.

Ownership is determined by responsibility and dependency direction rather than folder depth alone. Type-specific guards, composables and database schemas may live in an established flat technical directory when that is the repository convention; their names, imports and consumers must still make their type ownership explicit. Conversely, a file in a common space directory is not generic merely because it has a generic path or name.

Generic tests may use a concrete registered type to exercise a common endpoint or dispatcher, but they obtain valid type data from that type's fixture helper and assert only the common contract. Type-specific defaults, invariants, persistence graphs and behavior stay in type-specific tests. Common documentation explains the shared envelope, lifecycle and extension mechanism; concrete behavior belongs under `docs/src/entities/spaces/<type>/`. A concise, explicitly marked example or reference implementation link is allowed when it clarifies the generic rule without becoming a second source of truth.

## 2. Implementation map

The package is distributed across the existing architectural layers:

| Concern                                                    | Location                                                                                                                                                                                                                 | Required                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Type identity                                              | [`shared/constants/spaces/types.ts`](https://github.com/hahavenn/better/blob/main/shared/constants/spaces/types.ts)                                                                                                      | Yes                                           |
| Full and create schemas                                    | [`shared/schemas/spaces/__fullMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/spaces/__fullMap), [`__toCreateMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/spaces/__toCreateMap) | Yes                                           |
| Settings and update schema                                 | `shared/schemas/spaces/settings/<type>/`, [`__toUpdateMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/spaces/__toUpdateMap)                                                                           | When the type has settings                    |
| Shared types, constants, endpoint paths, and API responses | `shared/types/spaces/`, `shared/constants/spaces/`, `shared/apiResponses/spaces/`                                                                                                                                        | As applicable                                 |
| Database tables                                            | [`server/db/schemas/`](https://github.com/hahavenn/better/tree/main/server/db/schemas)                                                                                                                                   | When data is persisted                        |
| Settings persistence                                       | [`server/repositories/spaces/settings/`](https://github.com/hahavenn/better/tree/main/server/repositories/spaces/settings)                                                                                               | When the type has settings                    |
| Values retrieval                                           | [`server/repositories/spaces/values/__getValuesBySpaceId.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/spaces/values/__getValuesBySpaceId.ts)                                                    | Yes, including an empty-values implementation |
| Values persistence and lifecycle                           | `server/repositories/spaces/values/<type>/`, `server/services/spaces/values/<type>/`                                                                                                                                     | When the type owns values                     |
| Child API                                                  | `server/api/spaces/[spaceId]/<children>/`                                                                                                                                                                                | When child operations exist                   |
| Display name                                               | [`app/constants/spaces/typeNames/`](https://github.com/hahavenn/better/tree/main/app/constants/spaces/typeNames)                                                                                                         | Yes                                           |
| Icon                                                       | [`app/constants/spaces/typeIcons.ts`](https://github.com/hahavenn/better/blob/main/app/constants/spaces/typeIcons.ts)                                                                                                    | Optional                                      |
| Type UI                                                    | `app/components/spaces/{content,controls,more,settings,tutorial}/<type>/`                                                                                                                                                | Each location is optional                     |
| Client state and narrowing                                 | `app/stores/spaces/values/<type>/`, `app/composables/`                                                                                                                                                                   | As applicable                                 |
| Test helpers and coverage                                  | `tests/helpers/spaces/`, `tests/{unit,nuxt,api,playwright}/`                                                                                                                                                             | Yes, according to implemented behavior        |
| Type documentation                                         | `docs/src/entities/spaces/<type>/`                                                                                                                                                                                       | Yes                                           |

Implement dependencies in their allowed direction: API → validators → guards → services → repositories → database. Repositories are the only production application layer that accesses the database, and a repository never imports a service. When higher-layer preparation must run inside a repository transaction, the service creates and passes a transaction callback.

## 3. Register the type identity

Add the identifier to both `SPACE_TYPES` and `SPACE_TYPES_TUPLE` in [`shared/constants/spaces/types.ts`](https://github.com/hahavenn/better/blob/main/shared/constants/spaces/types.ts). The duplication is intentional: Zod and Drizzle require a literal tuple. [`tests/unit/constants/spaces/types.test.ts`](https://github.com/hahavenn/better/blob/main/tests/unit/constants/spaces/types.test.ts) keeps the declarations synchronized.

`SpaceType` in [`shared/types/spaces/core.ts`](https://github.com/hahavenn/better/blob/main/shared/types/spaces/core.ts) is derived from `SPACE_TYPES`, so do not manually add a union member. Review all complete `Record<SpaceType, ...>` registries after changing the type: TypeScript will identify registrations that every type must provide. Registries typed as `Partial<Record<SpaceType, ...>>` represent optional capabilities and need an entry only when the type supports that capability.

Add the localized display names in `app/constants/spaces/typeNames/<type>.ts` and register them in [`app/constants/spaces/typeNames/_.ts`](https://github.com/hahavenn/better/blob/main/app/constants/spaces/typeNames/_.ts). Every type must have a name for every configured locale so generic creation UI can present it. If the type has a dedicated generated icon, register it in [`app/constants/spaces/typeIcons.ts`](https://github.com/hahavenn/better/blob/main/app/constants/spaces/typeIcons.ts); absence is valid.

## 4. Define shared schemas and types

### 4.1. Full schema

Create `shared/schemas/spaces/__fullMap/<type>.ts` and register it in `shared/schemas/spaces/__fullMap/_.ts`. Spread the common `SpaceBaseSchema` shape, narrow `type` with `z.literal(...)`, and explicitly declare `settings` and `values`.

Full schemas obey the no-key-flickering rule. A property that has a value for some variants and none for others is always present. For example, a type without settings declares `settings: z.null()` and returns `settings: null`; it does not make the field optional. Use `z.strictObject`, follow the entity key order, and declare timestamps with `z.iso.datetime({ precision: 3 })` when the type owns timestamped child entities.

### 4.2. Creation schema

Create `shared/schemas/spaces/__toCreateMap/<type>.ts` and register it in `shared/schemas/spaces/__toCreateMap/_.ts`. It describes the type-varying part of space creation: the literal `type` plus complete `settings` and initial `values` data. The common fields come from [`shared/schemas/spaces/toCreate.ts`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/toCreate.ts).

Creation shapes may use `null` for server-generated IDs and timestamps, and may accept `tempId` for batch correlation. Cross-field invariants belong in schema refinements. A type without persisted settings still includes `settings: z.null()` in its creation contract. If the type does not accept initial values, declare the exact supported empty shape and omit the values-creation adapter later.

### 4.3. Settings and update schemas

When the type has settings, create the strict base settings schema under `shared/schemas/spaces/settings/<type>/_.ts`, create `shared/schemas/spaces/__toUpdateMap/<type>.ts`, and register the partial update schema in `__toUpdateMap/_.ts`. Creation requires the complete settings object; updates accept only mutable fields and make them optional.

When the type has no settings, do not add an update-map or settings-repository entry. Sending `settings` during update must remain invalid, while common fields and `baseSettings` can still be updated.

### 4.4. Child-entity schemas and validators

Place root values under `shared/schemas/spaces/values/<type>/` and nest further owned entities below that folder. Use the repository naming conventions: `_.ts` for a base schema, `_<property>.ts` for reusable descriptions, `toCreate.ts` and `toUpdate.ts` for operation shapes, and `__` for private machinery. Do not create barrel files.

Add thin validation wrappers under the matching `shared/validators/spaces/values/<type>/` structure. Endpoints call validators rather than parsing schemas or selecting validation errors themselves.

### 4.5. Derived types, defaults, and public contracts

Derive shared TypeScript types with `z.output`; do not rewrite schema shapes as interfaces. Type-owned settings belong under `shared/types/spaces/settings/<type>.ts`, and value types mirror their schema structure under `shared/types/spaces/values/<type>/`. The space-wide `SpaceFull`, `SpacePerTypeDataToCreate`, and settings update unions in [`shared/types/spaces/core.ts`](https://github.com/hahavenn/better/blob/main/shared/types/spaces/core.ts) are derived from the private maps.

Add type settings defaults to `shared/constants/spaces/settings/<type>.ts` and register them in `shared/constants/spaces/settings/_.ts`. Put child endpoint paths and value constants under `shared/constants/spaces/values/<type>/`. Add response aliases for new endpoints under the parallel `shared/apiResponses/spaces/` structure.

## 5. Add database persistence

Create tables in [`server/db/schemas/`](https://github.com/hahavenn/better/tree/main/server/db/schemas). Files in this folder use relative paths with explicit extensions for every non-library import. Follow the project entity key order: identity, content, state/display, relations, then `createdAt` and `updatedAt`.

A settings table is one-to-one with the space, uses `spaceId` as its key, and has a foreign key with `ON DELETE CASCADE`. Type settings share the space lifecycle and do not have their own timestamps. Every child table with no independent lifecycle uses `ON DELETE CASCADE` on its ownership foreign key so space and account deletion remove the complete ownership tree. Ordering links, shared entities, cross-references, and relations requiring data transformation choose `RESTRICT`/`NO ACTION`, `SET NULL`, or explicit transaction logic instead. Timestamped entities use the shared Drizzle custom type from `server/db/customTypes/timestamp.ts`, which stores PostgreSQL `timestamp(3) with time zone` while exposing exact `new Date().toISOString()` strings to application code: UTC, milliseconds, and a trailing `Z`.

After changing tables, follow the shared [database migration workflow](./databaseMigrations.md): generate and review the migration, commit it with the schema change, and apply or reset only the intended local databases.

## 6. Implement repositories

### 6.1. Settings repository

For a type with settings, create `server/repositories/spaces/settings/<type>/` following the Notes methods: get by space ID, optionally get by multiple space IDs, and transaction methods for create and partial update. Export the repository surface through its `index.ts` and register it in [`server/repositories/spaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/spaces/settings/_.ts). Space deletion removes the settings row through its ownership foreign key.

The internal `spaceId` column is removed before settings enter an API response. Common space services select the registered adapter and pass its transaction function into the common space repository; the common repository does not import the type repository.

### 6.2. Values repositories

Create the type's root repository under `server/repositories/spaces/values/<type>/` and nested repositories for child entities. Implement only operations supported by the feature, but expose a coherent repository surface through `index.ts`. Every type needs an entry in the full-values getter map because full space assembly calls it unconditionally; a type without values registers a getter that returns its declared empty contract.

Register supported space lifecycle operations in these files:

| Capability                                       | Registration                                                                                                                                                          |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Load `values` for a full space                   | [`server/repositories/spaces/values/__getValuesBySpaceId.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/spaces/values/__getValuesBySpaceId.ts) |
| Create initial `values` in the space transaction | [`server/services/spaces/values/__createTransactionMap.ts`](https://github.com/hahavenn/better/blob/main/server/services/spaces/values/__createTransactionMap.ts)     |

The creation map belongs to the service layer because it may prepare IDs, timestamps, and relations through type services before calling the repository with the active transaction.

### 6.3. Transactions and timestamp propagation

Space creation must atomically create the core row, `baseSettings`, type settings, and initial values. Space deletion removes the core row; ownership foreign keys atomically cascade through type-owned data and settings. A new type is incomplete until every strictly owned table forms an unbroken cascade path back to the space. Operations on descendants update `spaces.updatedAt`; nested mutations also touch the relevant parent entities. Reuse one ISO timestamp across every entity affected by one operation.

When a repository needs higher-layer work in its transaction, accept a typed optional `run<Something>Transaction` callback. Build and pass that callback in the service. Never import a service from a repository or place service-aware type registries in the repository layer.

## 7. Implement services and lifecycle adapters

Mirror the value repository structure under `server/services/spaces/values/<type>/`. Services validate business invariants, generate IDs and missing timestamps, prepare nested create data, compose repository operations, and return repository results without moving database access into the service layer.

Check each space lifecycle operation:

- Full retrieval uses the settings repository and values getter to assemble `settings` and `values` onto the common space.
- Creation extracts common, base-settings, type-settings, and values data, builds registered callbacks, and persists them in one transaction.
- Update extracts non-empty nested settings updates, passes transaction callbacks, and updates the space timestamp.
- Deletion relies on the ownership foreign keys declared by the type's tables; explicit transaction logic is added only for relationships that cannot be expressed by foreign-key actions.
- Duplication needs an adapter in `server/services/spaces/__duplicate/<type>.ts`, registered in `server/services/spaces/__duplicate/_.ts`. It converts a full original into fresh per-type creation data. Omit the entry only when duplication is intentionally unsupported.

The duplicate keeps user-visible type data but receives fresh IDs and timestamps; the common service forces `baseSettings.pinned` to `false`.

## 8. Add child API endpoints

Place type-owned child routes below `server/api/spaces/[spaceId]/`. Use resource-specific nested paths and mirror the route structure in endpoint constants, API response aliases, validators, tests, and documentation.

Every production endpoint follows this order:

1. Declare complete `defineRouteMeta({ openAPI: { ... } })` metadata, including summary, description, tags, request and response examples, and status codes.
2. Start protected routes with `ensureAuth(event)`.
3. Validate route parameters, query, and body through `shared/validators/`.
4. Verify space ownership with `ensureUserOwnSpace` and verify every nested entity belongs to its route parent.
5. Call a service; never access the database from a production endpoint.
6. Return the response shape declared in `shared/apiResponses/`.

Reserve `401` for a missing or invalid session. Follow existing error mapping for validation, forbidden operations, missing resources, retryable database locks, and unexpected repository errors.

## 9. Implement the frontend

The common space UI operates on `SpaceBase`. Type content that needs `settings` or `values` loads `SpaceFull` and narrows it by the literal `type`; common components and stores must not embed knowledge of type-owned fields.

### 9.1. Register applicable UI extension points

The six component registries under `app/components/spaces/` are independent and optional:

| Registry        | Type component              | Responsibility                                             |
| --------------- | --------------------------- | ---------------------------------------------------------- |
| `content/_.ts`  | `content/<type>/index.vue`  | Main active-space content                                  |
| `controls/_.ts` | `controls/<type>/index.vue` | Controls beside common space actions                       |
| `more/_.ts`     | `more/<type>/index.vue`     | Entries inside the common more-options menu                |
| `settings/_.ts` | `settings/<type>/index.vue` | Type settings used during creation                         |
| `creation/_.ts` | `creation/<type>/index.vue` | Type-owned action performed after common space creation    |
| `tutorial/_.ts` | `tutorial/<type>/index.vue` | Renderless provider of localized type-owned tutorial steps |

Do not add placeholder registrations for unsupported locations. A missing entry renders nothing and is a valid state.

A post-creation action uses the generic `{ type, data: unknown }` envelope in `useSpaceCreationStore`. The initiating type builds the opaque `data`; the registered type component narrows and interprets it, owns its requests and localized feedback, and emits completion to the common create page. The page may select the registered component by `SpaceType`, but it must not import a concrete type store, inspect the action data, or branch on a concrete type.

Register `tutorial/<type>/index.vue` only when the type has an interactive tutorial. The provider writes only its ordered feature steps to the `steps` model; `SpaceTutorial.vue` appends the common space-menu and optional switcher steps and owns offers, per-user acknowledgement, manual restart, errors and lifecycle cleanup. Put stable technical target values in `app/constants/spaces/tutorialTargets/<type>.ts` and attach them to the real feature controls. For an asynchronous action, emit a type-owned event through `SpaceTutorialEventChannelKey` only after the authoritative result is rendered, then let the provider emit the matching step id through `advance`. Do not move feature requests or business state into the common coordinator.

### 9.2. Load and narrow full data

The content root calls `useSpacesStore().fetchFull` on mount and when the active space ID changes. Create a type-specific narrowing composable, like [`app/composables/useNotesFullSpace.ts`](https://github.com/hahavenn/better/blob/main/app/composables/useNotesFullSpace.ts), when multiple consumers need safely narrowed settings or values. Refresh authoritative list or full data after mutations rather than teaching the common store how to rewrite a type-owned structure.

### 9.3. Choose the correct state owner

Use a type-specific Pinia store under `app/stores/spaces/values/<type>/` for mutable UI state shared across sibling branches such as content, controls, and more-options components. Use provide/inject for descendant-only context such as a refresh function. Invocation-local state can remain in a component or composable. Never create implicit shared singleton state through module-level refs in composables.

### 9.4. Requests and loading

Use `safeFetch` or the existing space store methods; never call `$fetch` directly. Handle both `{ ok: true, data }` and `{ ok: false, error }` explicitly. A control that starts a request or navigation and remains visible must show its loading state and reject repeated execution. Region-wide updates use `useContainerLoading`; background refreshes may use a non-blocking container outline.

Do not independently handle authenticated `401` responses in feature components because the centralized session lifecycle owns them.

### 9.5. Accessibility and action logging

Use semantic HTML, keyboard-operable controls, accessible names, linked form errors, and explicit focus restoration after dynamic deletion where needed. Reuse the existing dialogs and UI primitives.

Every new key user action exposes a stable `<entity>.<action>` target. Put `data-action-log` on the concrete feature-level interactive element when one DOM click represents the action; use the documented programmatic result path when no suitable single click exists. Do not put action targets in generic UI primitives or multi-action containers, and do not include IDs, names, labels, input values, or other user content. The logger already adds route, active space type, base settings, and type settings. See the [action logger guide](./frontend/actionLogger.md) for dropdown and select rules.

## 10. Add localization

The general ownership, catalog placement, connection and completeness rules live in the [frontend localization guide](./frontend/localization.md). The supported locale list in `nuxt.config.ts` is the single source of truth. A space type display name lives in `app/constants/spaces/typeNames/<type>.ts` because generic type-selection UI consumes it. Provide an explicit translation for every configured locale.

All other UI strings owned by the type live next to their component in `<component>.locales.json`, not inline in Vue files and not in global `i18n/locales/`. Connect each file with:

```vue
<i18n
  lang="json"
  src="./<component>.locales.json"
></i18n>
```

Read it through `useI18n({ useScope: "local" })`, and declare every configured locale in every local file. A type-owned message used by several type components follows the general promotion rule rather than being duplicated; global locale files contain only genuinely shared or non-SFC messages.

## 11. Add tests

Mirror the implementation rather than building a separate test-only architecture. Reuse existing helpers and add only helpers the new behavior needs.

New and changed type-specific tests must declare native `space/<type>` Vitest tags and `@space/<type>` Playwright tags. The canonical catalog is `tests/tags.ts`; concrete type definitions derive from `SPACE_TYPES_TUPLE` for both Vitest configurations. Use `@module-tag` only for wholly type-owned files; in mixed files, tag the relevant test or suite. Generic space behavior uses `spaces`, application/account settings use `settings`, and authentication/session behavior uses `auth`; the type's own settings retain its type tag. Use several tags only when the test actually verifies an intersection, and keep fixture-only dependencies out of its tags. Preserve tags when tests move and update them when responsibility changes. See [Selecting a domain](../testing/_.md#selecting-a-domain) for the complete boundaries, examples and native filters. Keep package.json commands at the suite level; do not add a command for each type or domain.

### 11.1. Constants, schemas, and validators

- Keep the `SPACE_TYPES`/tuple synchronization test current.
- Cover full, creation, and settings-update shapes, strict objects, nullable contracts, unsupported capabilities, and cross-field refinements.
- Update validator unit tests and affected API tests whenever schema behavior changes.
- Update complete-registry tests such as type option/name coverage.

### 11.2. Repositories and services

Repository unit tests are reserved for error behavior that API or end-to-end tests cannot reproduce, such as PostgreSQL retry and fatal mapping; success behavior is covered through the API. Every service method receives a unit test, including pass-through methods, preparation functions, lifecycle adapters, and transaction callback composition. Mock repositories and sibling services; service tests never access the real database.

### 11.3. API and helpers

Add helpers beneath `tests/helpers/spaces/` using the same type/value hierarchy. Reuse helpers for valid setup and assertions; send raw requests for invalid cases that typed helpers cannot express.

Mirror each route under `tests/api/spaces/`. Cover successful operations, body and field validation, authentication, ownership, parent-child mismatches, timestamps, transaction-visible effects, and full space composition. Follow the test grouping and ordering conventions in [`tests/AGENTS.md`](https://github.com/hahavenn/better/blob/main/tests/AGENTS.md).

### 11.4. Frontend tests

Test standalone stores, composables, utilities, and state transitions in `tests/unit/`. Test every user-facing Vue component under the corresponding `tests/nuxt/components/spaces/` path with `mountSuspended`; cover rendering, requests, emitted events, keyboard operation, focus, loading, and errors as applicable.

Add Playwright coverage for primary end-to-end behavior, responsive interactions, and browser-only contracts. Add or update visual baselines only when the type introduces a stable visual checkpoint and review the images before running `npm run test:playwright:update`.

## 12. Add documentation

Create `docs/src/entities/spaces/<type>/_.md` with the type overview, persistence model, settings, values, lifecycle behavior, and links to source files. Add separate child-entity and frontend pages when they carry durable contracts worth documenting. Register the pages in [`docs/src/entities/_.ts`](https://github.com/hahavenn/better/blob/main/docs/src/entities/_.ts).

Every space type must also provide an English user guide at `docs/src/entities/spaces/<type>/forUsers.md` and register it as `For users` inside that type's sidebar group. The common space actions menu builds the link from the type identifier, so this exact camelCase file name and location are a stable cross-type contract: the built page must be available at `/docs/entities/spaces/<type>/forUsers.html`.

Write the guide around the type's real user journeys rather than copying a rigid heading template. Provide a quick-reference map for common goals, then explain the type's purpose and mental model, the primary workflow from an empty space to a useful result, all user-visible actions and settings, how changes are saved, persistence and destructive behavior that can surprise a user, relevant desktop/mobile and keyboard differences, at least one practical example, and troubleshooting for likely points of confusion. Include current screenshots for the main interface and any interaction whose placement or visual state is important; annotate the surrounding prose so users can map visible control groups to their responsibilities. Use stable Playwright snapshots as the reviewed source when they already represent the documented state. Import selected snapshot files from `tests/playwright/screenshots/` in the page's `<script setup>` block and render them with bound image sources so Vite processes the same files in development and production; do not create documentation-only copies of those snapshots. Identify behavior that is desktop-only or session-only explicitly. Omit sections that do not apply instead of filling them with boilerplate.

Update existing architecture, entity, or developer documentation when the new type changes a public contract or convention. Do not duplicate this implementation checklist elsewhere; link to this guide instead.

## 13. Verification

During implementation, run only the focused tests for files being changed. After the whole task is complete:

1. Run both `npm run biome` and `npm run typecheck` and fix every diagnostic.
2. Verify every complete registry and every optional capability registration against the contract decided in section 1.
3. Verify every local locale file contains every locale from `nuxt.config.ts`.
4. Verify full, create, update, duplicate, and deletion representations keep stable keys and preserve transaction boundaries.
5. Verify technical and user documentation, sidebar navigation, and the exact `/docs/entities/spaces/<type>/forUsers.html` route match the implementation.
6. Run the complete `test:unit`, `test:nuxt`, `test:api`, and `test:playwright` suites only when the developer explicitly requests them.

## 14. Final checklist

- [ ] The identifier is present in `SPACE_TYPES` and `SPACE_TYPES_TUPLE`.
- [ ] The type has localized display names for every configured locale.
- [ ] Full and creation schemas are registered and explicitly declare `type`, `settings`, and `values`.
- [ ] The settings base, update schema, defaults, table, and repository are either all implemented or intentionally unsupported; creation and active-space settings UI exist where the product contract needs user controls.
- [ ] Child schemas, shared types, constants, validators, endpoint paths, and response types mirror the entity hierarchy.
- [ ] Database tables have correct keys, relations, cascades, ordering, and timestamp fields.
- [ ] Full retrieval, initial-values creation, and duplication adapters are registered where supported; every strictly owned table has an unbroken `ON DELETE CASCADE` path to the space.
- [ ] Type-specific cascade tests under `tests/api/spaces/delete/<type>/` and `tests/api/users/me/delete/spaces/<type>.test.ts` verify space and account deletion without adding type-owned persistence details to generic endpoint tests.
- [ ] Services preserve business rules, transaction boundaries, and timestamp propagation.
- [ ] Child endpoints include validation, guards, ownership checks, OpenAPI metadata, and response contracts.
- [ ] Applicable content, controls, more-options, settings, tutorials, stores, and narrowing composables are registered.
- [ ] Every type-owned component string is local and translated into every supported locale.
- [ ] Key user actions have stable, privacy-safe targets through the appropriate feature-level DOM attribute or documented programmatic result path.
- [ ] Helpers and unit, API, Nuxt, and Playwright tests cover the implemented behavior at the correct layer.
- [ ] The type overview, child-entity pages, frontend documentation, English `forUsers.md` guide with examples and screenshots, and sidebar navigation are present; `/docs/entities/spaces/<type>/forUsers.html` builds successfully.
- [ ] Focused tests, `npm run biome`, and `npm run typecheck` pass.

## 15. Reference implementation

Use the [`notes` documentation](../entities/spaces/notes/_.md) and these roots as the concrete file map:

- Shared contract: `shared/{constants,schemas,types,validators,apiResponses}/spaces/**/notes/`
- Database: `server/db/schemas/{spaceNotesSettings,notes,noteItems}.ts`
- Server: `server/{repositories,services}/spaces/{settings,values}/notes/` and `server/api/spaces/[spaceId]/notes/`
- Frontend: `app/components/spaces/{content,controls,more,settings,tutorial}/notes/`, `app/stores/spaces/values/notes/`, and `app/composables/useNotesFullSpace.ts`
- Tests: `tests/helpers/spaces/**/notes/`, `tests/unit/services/spaces/**/notes/`, `tests/api/spaces/**/notes/`, and `tests/nuxt/components/spaces/**/notes/`
- Documentation: `docs/src/entities/spaces/notes/`
