# Space lifecycle

Space operations follow the standard `API → validators → guards → services → repositories → database` flow. Services compose common behavior with adapters owned by the selected type; repositories remain the only layer that accesses the database.

[[toc]]

See the [Passwords lifecycle](./passwords/lifecycle.md) for encrypted entry requests, key handoff, staging, protection changes and cleanup.

## List and full retrieval

`GET /api/spaces` returns the authenticated user's spaces and optionally filters by `type`. The repository joins `space_base_settings`, so every item includes `baseSettings`; type-specific settings and values are not loaded.

`GET /api/spaces/:spaceId` validates authentication, route ID, and ownership, then builds the full representation. The service reads the core row and base settings, selects a type-specific settings repository when registered, and loads values through the type's getter. Internal `spaceId` fields from settings rows are removed before the objects are merged into the response.

Sources: [`index.get.ts`](https://github.com/hahavenn/better/blob/main/server/api/spaces/index.get.ts), [`__getFullById.ts`](https://github.com/hahavenn/better/blob/main/server/services/spaces/__getFullById.ts)

## Create

`POST /api/spaces` accepts an array of creation objects. It returns `201 Created` when every item succeeds and `207 Multi-Status` for a mixed result.

For every valid item, the service generates the ID, resolves timestamps, separates `baseSettings`, `settings`, and `values` from the core row, and builds registered transaction callbacks. The repository creates the core row, base settings, type-specific settings, and any provided initial values in one transaction. Spaces are processed one by one so the response can report individual successes and failures.

Source: [`server/services/spaces/__create.ts`](https://github.com/hahavenn/better/blob/main/server/services/spaces/__create.ts)

## Update

`PATCH /api/spaces/:spaceId` validates the partial update against the space's existing type. Mutable common fields, ordinary mutable `baseSettings`, and type-specific `settings` can be changed together. The security-sensitive `baseSettings.deleteRequiresPassword` field is rejected by this general contract.

The service removes settings objects from the core update and creates callbacks for non-empty nested updates. The repository runs the core update and those callbacks in one transaction. Unless supplied by the synchronization contract, `updatedAt` is set to the current ISO timestamp. Identity, owner, type, and `createdAt` are immutable.

Source: [`server/services/spaces/__updateById.ts`](https://github.com/hahavenn/better/blob/main/server/services/spaces/__updateById.ts)

Deletion protection has a dedicated `PATCH /api/spaces/:spaceId/deletion-protection` contract. Enabling it needs no credentials. Disabling it requires the owner's current password. The repository locks the base-settings row, verifies the password through a service callback, locks and checks the verified user session version, then updates the setting and parent timestamp in one transaction.

## Archive and restore

Both operations use the owner-checked `PATCH /api/spaces/:spaceId` endpoint and return 204. The client sends the archive time in `archivedAt` and the service uses that same instant for `updatedAt`. Restoration sends `archivedAt: null` and follows the normal update timestamp rule. Changes to content leave the archive date intact. Both GET endpoints include archived spaces. The normal ownership checks, vault protection, attachment lifecycle and deletion rules continue to apply.

Changing `baseSettings.pinned` and `archivedAt` together returns 400. A pin change on an archived space returns 409. The transaction checks archive state under the space update lock and rolls back the entire change on conflict. Restore before changing pinning. Duplicating a supported archived space creates an unarchived, unpinned copy.

## Delete

`DELETE /api/spaces/:spaceId` removes the space row. An unprotected space needs no request body. A protected space requires `{ password }`; missing and incorrect passwords leave the complete graph unchanged. The repository locks and rechecks base settings inside the deletion transaction, invokes current-password verification only when protection is enabled, and guards the final mutation with the verified user session version. Ownership foreign keys with `ON DELETE CASCADE` then atomically remove base settings, type settings, and type-owned values without type-specific deletion callbacks.

Deleting the account is an intentional exception. That operation already verifies the current username and password, then deletes all owned spaces through the user foreign-key cascade without a separate password prompt per protected space.

Source: [`server/repositories/spaces/__deleteById.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/spaces/__deleteById.ts)

## Duplicate

`POST /api/spaces/:spaceId/duplicate` loads the full original and dispatches to the type's duplicate adapter. The copy keeps the name, description, deletion protection, type and type-owned data selected by that adapter, but receives fresh identity and timestamps. It is always created with `baseSettings.pinned: false`.

Support is explicitly declared in `SPACE_TYPE_CAPABILITIES`. A type declaring `duplicate: false` registers a `null` adapter; the service returns `UNSUPPORTED` and the endpoint maps it to `422` after authentication and ownership checks, without creating a copy. A type declaring support must register an adapter; its absence is an internal configuration error and remains `500`. The conditional adapter-map type checks these declarations against one another.

Source: [`server/services/spaces/__duplicate.ts`](https://github.com/hahavenn/better/blob/main/server/services/spaces/__duplicate.ts)

## Timestamp propagation

`updatedAt` describes the latest change anywhere in the space hierarchy:

- Updating common fields or either settings object updates the space timestamp.
- Mutating type-owned descendants touches the space and any intermediate owned ancestors required by the type's lifecycle contract.
- One operation reuses one timestamp across affected entities.

Creation paths accept nullable timestamps for synchronization. Otherwise services generate ISO timestamps, and type adapters preserve any ordering guarantees declared by their contracts.

## Errors and access

All endpoints require authentication. Specific-resource routes validate UUIDs and ownership; nested type-owned routes also verify parent-child relationships. Validation failures produce client errors, retryable database locking maps to `503 Service Unavailable`, and unexpected repository failures map to server errors and are logged.

See the [API architecture guide](../../developerGuidelines/api/architecture.md) and [API rules](../../developerGuidelines/api/rules.md).
