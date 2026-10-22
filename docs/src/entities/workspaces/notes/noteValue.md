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

Copying to another note also creates fresh identity and timestamps, so the copy is displayed last in its destination. Moving preserves identity and `createdAt`; the value therefore keeps its historical position in the destination's `createdAt` order. Both operations preserve completion only when the destination note has `canBeComplete: true`; otherwise the server normalizes `complete` to `false`.

## Update and deletion

`NoteValueToUpdateSchema` permits partial changes to `type`, `value`, `complete`, and `updatedAt`. It excludes `id`, `noteId`, and `createdAt`.

Updating, deleting, or duplicating a value touches its parent note and workspace using one operation timestamp. Changing one, selected, or all parent notes to `canBeComplete: false` resets all affected values to `complete: false` without individual client patches; the resets and hierarchy timestamp share the checklist operation transaction.

Copying touches only the target note and workspace. Moving touches the source and target notes and both workspaces atomically with one operation timestamp; a same-workspace move touches that workspace once.

## Endpoints

| Operation | Endpoint | Success response |
| --- | --- | --- |
| Create one or more | `POST /api/workspaces/:workspaceId/notes/:noteId/notes-values` | Created IDs with optional `tempId`. |
| Update | `PATCH /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId` | `204 No Content`. |
| Delete | `DELETE /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId` | `204 No Content`. |
| Duplicate | `POST /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId/duplicate` | Created note value. |
| Copy to another note | `POST /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId/copy` with `{ targetWorkspaceId, targetNoteId }` | Created note value copy. |
| Move to another note | `POST /api/workspaces/:workspaceId/notes/:noteId/notes-values/:noteValueId/move` with `{ targetWorkspaceId, targetNoteId }` | Moved note value. |
| Move to a new untitled note | The same move endpoint with `targetNoteId: null` | Moved value in the created note. |

Guards require authentication and ownership, then verify source and target note-to-workspace and value-to-note membership. Copy and move reject the source note as the target and require the target workspace to be a Notes workspace. A null move target creates an untitled note with `canBeComplete: false` in the target workspace in the same transaction as the move.

## Tests

API tests live under [`tests/api/workspaces/values/notes/values/notesValues/`](https://github.com/hahavenn/better/tree/main/tests/api/workspaces/values/notes/values/notesValues). Matching unit paths cover services and repository error mapping.
