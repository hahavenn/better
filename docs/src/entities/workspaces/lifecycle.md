# Workspace lifecycle

Workspace operations follow the standard `API → validators → guards → services → repositories → database` flow. Services compose common behavior with adapters owned by the selected type; repositories remain the only layer that accesses the database.

[[toc]]

## List and full retrieval

`GET /api/workspaces` returns the authenticated user's workspaces and optionally filters by `type`. The repository joins `workspace_base_settings`, so every item includes `baseSettings`; type-specific settings and values are not loaded.

`GET /api/workspaces/:workspaceId` validates authentication, route ID, and ownership, then builds the full representation. The service reads the core row and base settings, selects a type-specific settings repository when registered, and loads values through the type's getter. Internal `workspaceId` fields from settings rows are removed before the objects are merged into the response.

Sources: [`index.get.ts`](https://github.com/hahavenn/better/blob/main/server/api/workspaces/index.get.ts), [`__getFullById.ts`](https://github.com/hahavenn/better/blob/main/server/services/workspaces/__getFullById.ts)

## Create

`POST /api/workspaces` accepts an array of creation objects. It returns `201 Created` when every item succeeds and `207 Multi-Status` for a mixed result.

For every valid item, the service generates the ID, resolves timestamps, separates `baseSettings`, `settings`, and `values` from the core row, and builds registered transaction callbacks. The repository creates the core row, base settings, type-specific settings, and initial values in one transaction. Workspaces are processed one by one so the response can report individual successes and failures.

Source: [`server/services/workspaces/__create.ts`](https://github.com/hahavenn/better/blob/main/server/services/workspaces/__create.ts)

## Update

`PATCH /api/workspaces/:workspaceId` validates the partial update against the workspace's existing type. Mutable common fields, `baseSettings`, and type-specific `settings` can be changed together.

The service removes settings objects from the core update and creates callbacks for non-empty nested updates. The repository runs the core update and those callbacks in one transaction. Unless supplied by the synchronization contract, `updatedAt` is set to the current ISO timestamp. Identity, owner, type, and `createdAt` are immutable.

Source: [`server/services/workspaces/__updateById.ts`](https://github.com/hahavenn/better/blob/main/server/services/workspaces/__updateById.ts)

## Delete

`DELETE /api/workspaces/:workspaceId` removes the workspace and owned data. The service determines the stored type and supplies callbacks for base settings and registered type settings. The repository deletes those settings, invokes the type's values-deletion adapter, and deletes the core row in one transaction.

Source: [`server/repositories/workspaces/__deleteById.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/workspaces/__deleteById.ts)

## Duplicate

`POST /api/workspaces/:workspaceId/duplicate` loads the full original and dispatches to the type's duplicate adapter. The copy keeps the name, description, type, type settings, values, and completion state, but receives fresh identity and timestamps. It is always created with `baseSettings.pinned: false`.

A type without a duplicate adapter does not support duplication. Notes duplication preserves visible note order while replacing workspace, note, and note-value identities.

Source: [`server/services/workspaces/__duplicate.ts`](https://github.com/hahavenn/better/blob/main/server/services/workspaces/__duplicate.ts)

## Timestamp propagation

`updatedAt` describes the latest change anywhere in the workspace hierarchy:

- Updating common fields or either settings object updates the workspace timestamp.
- Creating, updating, deleting, or duplicating a note touches its workspace.
- Mutating a note value touches both its note and workspace.
- One operation reuses one timestamp across affected entities.

Creation paths accept nullable timestamps for synchronization. Otherwise services generate ISO timestamps; batched notes and values use monotonic timestamps to preserve deterministic order within a millisecond.

## Errors and access

All endpoints require authentication. Specific-resource routes validate UUIDs and ownership; nested Notes routes also verify parent-child relationships. Validation failures produce client errors, retryable database locking maps to `503 Service Unavailable`, and unexpected repository failures map to server errors and are logged.

See the [API architecture guide](../../developerGuidelines/api/architecture.md) and [API rules](../../developerGuidelines/api/rules.md).
