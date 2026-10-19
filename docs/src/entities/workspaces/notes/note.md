# Note

A note is the root content entity of a Notes workspace. It belongs to one workspace, participates in linked display order, and owns zero or more note values.

[[toc]]

## Shape

The persisted row is defined by `notesTable`:

<<< ../../../../../server/db/schemas/notes.ts#notesTable

[`NoteBaseSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/values/notes/_.ts) provides runtime validation for this shape. [`NoteBaseWithValuesSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/values/notes/_withValues.ts) adds `values: NoteValueBase[]`; this enriched representation is nested inside a full Notes workspace.

## Creation

`NoteToCreateSchema` uses `id: null`, nullable timestamps, optional `tempId`, and an array of values to create. Through the dedicated endpoint, each `workspaceId` must match the route. Inside workspace creation, `workspaceId` must be `null` because the server has not generated it yet.

The service generates IDs and missing timestamps, prepares nested values, and inserts the batch. Generated timestamps are monotonic within the batch. Invalid external `afterId` references are replaced while preparing the chain rather than persisted.

Creating notes and touching the parent workspace happen in one transaction. The response maps generated IDs to optional `tempId` values.

## Completion capability

A note with `canBeComplete: false` cannot be created with completed child values. Updating an existing note from completable to non-completable resets every child value to `complete: false`; the resets and hierarchy timestamp changes share one transaction and timestamp.

## Ordering

`afterId` identifies the note immediately preceding the current one. `null` identifies a head. `NotesHelper.sortByAfterId` reconstructs display order, while `NotesHelper.getAfterIdUpdates` finds links required to linearize a visible order.

The client persists drag-and-drop or keyboard reordering as targeted note patches. Duplicating a note places the copy immediately before the original: the copy takes the original's previous `afterId`, and the original is relinked to the copy in the creation transaction.

Cross-workspace copying creates a new head in the target Notes workspace and relinks its previous first note after the copy. Creating the note and values, relinking the target order, and touching the target workspace share one transaction. The source note and workspace are not changed.

## Update and deletion

`NoteToUpdateSchema` permits partial changes to `name`, `canBeComplete`, `afterId`, and `updatedAt`. It excludes `id`, `workspaceId`, and `createdAt`.

Deleting a note also deletes its values. Creating, updating, deleting, and duplicating a note touches the parent workspace's `updatedAt`.

## Endpoints

| Operation | Endpoint | Success response |
| --- | --- | --- |
| Create one or more | `POST /api/workspaces/:workspaceId/notes` | Created IDs with optional `tempId`. |
| Update | `PATCH /api/workspaces/:workspaceId/notes/:noteId` | `204 No Content`. |
| Delete | `DELETE /api/workspaces/:workspaceId/notes/:noteId` | `204 No Content`. |
| Duplicate | `POST /api/workspaces/:workspaceId/notes/:noteId/duplicate` | Created note with its values. |
| Copy to another workspace | `POST /api/workspaces/:workspaceId/notes/:noteId/copy` with `{ targetWorkspaceId }` | Created note with its values. |

Guards validate IDs, require ownership of both workspaces, verify source-note membership, reject an identical source and target, and require the target to be a Notes workspace. The server reads authoritative source content rather than accepting it from the client. The copy receives fresh IDs and timestamps while preserving the name, `canBeComplete`, values, and their completion states.

## Tests

API tests live under [`tests/api/workspaces/values/notes/`](https://github.com/hahavenn/better/tree/main/tests/api/workspaces/values/notes). Matching unit paths cover service behavior, repository error mapping, and shared ordering helpers; components are covered by Nuxt and Playwright tests.
