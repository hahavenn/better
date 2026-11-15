# Note item

A note item is the leaf content entity inside a note. It stores typed content and a completion state controlled by the parent note's `canBeComplete` capability.

[[toc]]

## Shape

The persisted row is defined by `noteItemsTable`:

<<< ../../../../../server/db/schemas/noteItems.ts#noteItemsTable

[`NoteItemBaseSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/values/notes/items/_.ts) provides runtime validation for this shape. The type registry supports `text`, `image`, `video`, `audio`, `pdf` and `file` and lives in [`noteItems.ts`](https://github.com/hahavenn/better/blob/main/shared/constants/spaces/values/notes/items/noteItems.ts). The database table name is `noteItems`.

Public file items include always-present `file` metadata and a `fileId` relation; text uses `null` for both. Only `fileId` is persisted in `noteItems`; joined reads and mutation results obtain metadata from `files`. `value` is the text content or an editable file caption (an empty string represents an absent caption). Preparation discards compatibility input metadata, and insertion validates the original's actual owner and type by fileId, so copying never trusts client-supplied names, MIME or ownership. See [Files in Notes](./files.md).

## Text links and editing

Item text and file captions remain plain strings. Outside editing and item selection, HTTP/HTTPS addresses and addresses beginning with `www.` are displayed as native links. Recognition is case-insensitive; `www.` destinations use HTTPS. Bare domains such as `example.com`, email addresses and other protocols remain text. Candidates must parse as web URLs; surrounding quotes, trailing sentence punctuation and unmatched closing brackets are excluded from the destination, while balanced brackets inside an address are preserved. The original text is never rewritten.

Clicking a link opens it in a new tab without starting editing. Native link keyboard activation and browser link actions remain available. Clicking surrounding text edits the complete original value, including every address. An item consisting entirely of a link can be edited through its existing item menu. While editing, the value is ordinary text; while selecting items, links are rendered as plain text and the row selects the item instead of navigating.

## Creation

`NoteItemToCreateSchema` requires `id: null`, accepts nullable timestamps, and permits optional `tempId`. Through the dedicated endpoint, `noteId` must match the route. Items nested inside a newly created note use `noteId: null`; the service replaces it after generating the parent ID.

The service generates UUIDs and missing timestamps and strips `tempId` before persistence. Server-generated `createdAt` values are monotonic within a batch. Before direct creation, the endpoint reads the target note's `canBeComplete`; `complete: true` is rejected for a non-completable note.

## Ordering and duplication

Items are displayed in ascending `createdAt` order. They have no `afterId` and currently no reorder endpoint.

Duplicating an item creates fresh identity and timestamps while preserving `type`, `value`, and `complete`. Batch duplication processes the explicit IDs in source display order and creates the copies as one atomic operation. The new creation timestamps determine their positions.

Copying to another note also creates fresh identity and timestamps, so the copy is displayed last in its destination. Moving preserves identity and `createdAt`; the item therefore keeps its historical position in the destination's `createdAt` order. Both operations preserve completion only when the destination note has `canBeComplete: true`; otherwise the server normalizes `complete` to `false`.

## Update and deletion

`NoteItemToUpdateSchema` permits partial changes to `value`, `complete`, and `updatedAt`, plus an unchanged `type` for compatibility. The content type and file association are immutable. It excludes `id`, `noteId`, and `createdAt`.

Updating, deleting, or duplicating an item touches its parent note and space using one operation timestamp. Changing one, selected, or all parent notes to `canBeComplete: false` resets all affected items to `complete: false` without individual client patches; the resets and hierarchy timestamp share the checklist operation transaction.

Copying touches only the target note and space. Moving touches the source and target notes and both spaces atomically with one operation timestamp; a same-space move touches that space once.

## Endpoints

| Operation                     | Endpoint                                                                                                      | Success response                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Create one or more            | `POST /api/spaces/:spaceId/notes/:noteId/note-items`                                                          | Created IDs with optional `tempId`.                                      |
| Update                        | `PATCH /api/spaces/:spaceId/notes/:noteId/note-items/:noteItemId`                                             | `204 No Content`.                                                        |
| Delete                        | `DELETE /api/spaces/:spaceId/notes/:noteId/note-items/:noteItemId`                                            | `204 No Content`.                                                        |
| Delete selected               | `DELETE /api/spaces/:spaceId/notes/:noteId/note-items` with an ID array                                       | `204 No Content`.                                                        |
| Duplicate                     | `POST /api/spaces/:spaceId/notes/:noteId/note-items/:noteItemId/duplicate`                                    | Created note item.                                                       |
| Duplicate selected            | `POST /api/spaces/:spaceId/notes/:noteId/note-items/duplicate` with an ID array                               | Created note item copies.                                                |
| Copy to another note          | `POST /api/spaces/:spaceId/notes/:noteId/note-items/:noteItemId/copy` with `{ targetSpaceId, targetNoteId }`  | Created note item copy.                                                  |
| Copy selected to another note | `POST /api/spaces/:spaceId/notes/:noteId/note-items/copy` with `{ noteItemIds, targetSpaceId, targetNoteId }` | Created note item copies.                                                |
| Move to another note          | `POST /api/spaces/:spaceId/notes/:noteId/note-items/:noteItemId/move` with `{ targetSpaceId, targetNoteId }`  | Moved note item.                                                         |
| Move to a new untitled note   | The same move endpoint with `targetNoteId: null`                                                              | Moved item in the created note.                                          |
| Move selected                 | `POST /api/spaces/:spaceId/notes/:noteId/note-items/move` with `{ noteItemIds, targetSpaceId, targetNoteId }` | Moved note items; a null target creates one untitled note for the batch. |

Guards require authentication and ownership, then verify source and target note-to-space and item-to-note membership. Batch inputs must contain at least one unique ID, and every selected item must belong to the route's source note; validation and writes are atomic, so an invalid member leaves the entire collection unchanged. Copy and move reject the source note as the target and require the target space to be a Notes space. A null move target creates one untitled note with `canBeComplete: false` in the target space in the same transaction as the move.

## Tests

API tests live under [`tests/api/spaces/values/notes/items/noteItems/`](https://github.com/hahavenn/better/tree/main/tests/api/spaces/values/notes/items/noteItems). Matching unit paths cover services and repository error mapping.
