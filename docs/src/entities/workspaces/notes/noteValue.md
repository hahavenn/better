# Note value

A note value is the leaf content entity inside a note. It stores typed content and a completion state controlled by the parent note's `canBeComplete` capability.

[[toc]]

## Shape

The persisted row is defined by `notesValuesTable`:

<<< ../../../../../server/db/schemas/notesValues.ts#notesValuesTable

[`NoteValueBaseSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/values/notes/values/_.ts) provides runtime validation for this shape. The current type registry supports only `text` and lives in [`notesValues.ts`](https://github.com/hahavenn/better/blob/main/shared/constants/workspaces/values/notes/values/notesValues.ts). The database table name remains `notesValues`.

## Creation

`NoteValueToCreateSchema` requires `id: null`, accepts nullable timestamps, and permits optional `tempId`. Through the dedicated endpoint, `noteId` must match the route. Values nested inside a newly created note use `noteId: null`; the service replaces it after generating the parent ID.

The service generates UUIDs and missing timestamps and strips `tempId` before persistence. Server-generated `createdAt` values are monotonic within a batch. Before direct creation, the endpoint reads the target note's `canBeComplete`; `complete: true` is rejected for a non-completable note.

## Ordering and duplication

Values are displayed in ascending `createdAt` order. They have no `afterId` and currently no reorder endpoint.

Duplicating a value creates fresh identity and timestamps while preserving `type`, `value`, and `complete`. The new creation timestamp determines its position.

## Update and deletion

`NoteValueToUpdateSchema` permits partial changes to `type`, `value`, `complete`, and `updatedAt`. It excludes `id`, `noteId`, and `createdAt`.

Updating, deleting, or duplicating a value touches its parent note and workspace using one operation timestamp. Changing the parent note to `canBeComplete: false` resets all its values to `complete: false` without individual client patches.

## Endpoints

| Operation | Endpoint | Success response |
| --- | --- | --- |
| Create one or more | `POST /api/workspaces/:workspaceId/notes/:noteId/notes-values` | Created IDs with optional `tempId`. |
| Update | `PATCH /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId` | `204 No Content`. |
| Delete | `DELETE /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId` | `204 No Content`. |
| Duplicate | `POST /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId/duplicate` | Created note value. |

Guards require authentication and ownership, then verify note-to-workspace and value-to-note membership.

## Tests

API tests live under [`tests/api/workspaces/values/notes/values/notesValues/`](https://github.com/hahavenn/better/tree/main/tests/api/workspaces/values/notes/values/notesValues). Matching unit paths cover services and repository error mapping.
