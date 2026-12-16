# Note

A note is the root content entity of a Notes space. It belongs to one space, participates in linked display order, and owns zero or more note items.

[[toc]]

## Shape

The persisted row is defined by `notesTable`:

<<< ../../../../../server/db/schemas/notes.ts#notesTable

[`NoteBaseSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/values/notes/_.ts) provides runtime validation for this shape. [`NoteBaseWithItemsSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/values/notes/_withItems.ts) adds `items: NoteItemBase[]`; this enriched representation is nested inside a full Notes space.

## Creation

`NoteToCreateSchema` uses `id: null`, nullable timestamps, optional `tempId`, and an array of items to create. Through the dedicated endpoint, each `spaceId` must match the route. Inside space creation, `spaceId` must be `null` because the server has not generated it yet.

The service generates IDs and missing timestamps, prepares nested items, and inserts the batch. Generated timestamps are monotonic within the batch. Invalid external `afterId` references are replaced while preparing the chain rather than persisted.

Creating notes and touching the parent space happen in one transaction. The response maps generated IDs to optional `tempId` values.

## Completion capability

A note with `canBeComplete: false` cannot be created with completed child items. Updating one, selected, or all notes from completable to non-completable resets every affected child item to `complete: false`; the note updates, resets, and hierarchy timestamp change share one transaction and timestamp. The bulk checklist endpoint accepts either a non-empty unique selected array with per-note `enabled` values or the exact bodyless `checklistAll=true&enabled=true|false` query. The modes cannot be combined, and all-mode on an empty space does not touch it.

## Palette

`palette` is always present in the full note and is either a registered fixed palette name or `null`. New notes use `null`, which follows the application's current thematic color, including the already resolved random theme. A fixed note palette takes priority over later application-theme changes; `random` and arbitrary CSS colors are not accepted as note palettes.

The note menu's Color action replaces the action list with the shared palette grid and Back control. The Theme color button below the grid clears the fixed choice to `null`. Choosing a color or Theme color closes the menu and saves immediately; failures restore the previous value. Repeated saves are blocked until completion. Back returns keyboard focus to Color; opening the picker focuses the selected swatch or Theme color.

The header uses the effective palette's `bg-default`, its title and completion count use `text-default`, and the card border uses `border-default`. Ordinary buttons and checkboxes in the card, its items and menus inherit the effective palette, while destructive actions retain their semantic colors. The item surface and ordinary body text stay unchanged. Selection and upload outlines remain independent of the decorative color.

Creation, reload, copying, duplication and movement preserve the stored fixed key or `null`, including bulk operations and whole-space duplication. PATCH omission preserves the current palette; explicit `null` restores theme inheritance. Palette updates use the existing note transaction and touch the parent space timestamp.

## Ordering

`afterId` identifies the note immediately preceding the current one. `null` identifies a head. `NotesHelper.sortByAfterId` reconstructs display order, while `NotesHelper.getAfterIdUpdates` finds links required to linearize a visible order.

The client persists drag-and-drop or keyboard reordering as targeted note patches. Duplicating a note places the copy immediately before the original: the copy takes the original's display predecessor, and the original is relinked to the copy in the creation transaction. Bulk duplication resolves targets in source display order, creates all complete copies, relinks every affected original, and touches the space once in the same retryable transaction. This also preserves the copy-before-original contract when stored links contain several list heads.

Cross-space copying creates one source-ordered block at the head of the target Notes space and relinks its previous first note after the last copy. Creating every note and item, relinking the target order, and touching the target space share one transaction. The source notes and space are not changed. The single-note operation delegates to this bulk service while retaining its single-object response.

Cross-space moving preserves note and item IDs, content, completion state, and creation timestamps. Moving one, selected, or all notes resolves the moved block in source display order, repairs the surviving source chain, and places the block at the target head before its previous content. These link changes, every moved note's `spaceId`, and both space timestamps share one transaction and operation timestamp. Moved notes and every note whose ordering link changed receive that timestamp; child items remain unchanged. The single-note operation delegates to the bulk service while retaining its object response.

## Update and deletion

`NoteToUpdateSchema` permits partial changes to `name`, `canBeComplete`, `palette`, `afterId`, and `updatedAt`. It excludes `id`, `spaceId`, and `createdAt`.

Deleting a note also deletes its items. Creating, updating, deleting, and duplicating one or more notes touches the parent space's `updatedAt`; an explicit duplicate-all operation on an empty space is a no-op and does not touch it. Moving touches both source and target spaces.

## Endpoints

| Operation                              | Endpoint                                                                                                                                                                         | Success response                                        |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Create one or more                     | `POST /api/spaces/:spaceId/notes`                                                                                                                                                | Created IDs with optional `tempId`.                     |
| Update                                 | `PATCH /api/spaces/:spaceId/notes/:noteId`                                                                                                                                       | `204 No Content`.                                       |
| Set checklist mode for selected or all | `PATCH /api/spaces/:spaceId/notes/checklist` with a non-empty unique `{ id, enabled }[]`, or no body and `?checklistAll=true&enabled=true` or `?checklistAll=true&enabled=false` | `204 No Content`.                                       |
| Delete                                 | `DELETE /api/spaces/:spaceId/notes/:noteId`                                                                                                                                      | `204 No Content`.                                       |
| Duplicate                              | `POST /api/spaces/:spaceId/notes/:noteId/duplicate`                                                                                                                              | Created note with its items.                            |
| Duplicate selected or all              | `POST /api/spaces/:spaceId/notes/duplicate` with a non-empty unique ID array, or no body and `?duplicateAll=true`                                                                | Created notes with their items in source display order. |
| Copy to another space                  | `POST /api/spaces/:spaceId/notes/:noteId/copy` with `{ targetSpaceId }`                                                                                                          | Created note with its items.                            |
| Copy selected or all to another space  | `POST /api/spaces/:spaceId/notes/copy` with `{ noteIds, targetSpaceId }`, or `{ targetSpaceId }` and `?copyAll=true`                                                             | Created notes with their items in source display order. |
| Move to another space                  | `POST /api/spaces/:spaceId/notes/:noteId/move` with `{ targetSpaceId }`                                                                                                          | Moved note with its unchanged items.                    |
| Move selected or all to another space  | `POST /api/spaces/:spaceId/notes/move` with `{ noteIds, targetSpaceId }`, or `{ targetSpaceId }` and `?moveAll=true`                                                             | Moved notes with their items in source display order.   |

Bulk duplication requires exactly one mode. Selected duplication rejects missing, invalid, empty, repeated, or cross-space IDs before creating anything; duplicate-all requires the exact explicit query and no body. The existing single-note endpoint delegates to the same service while retaining its single-object response.

Bulk copy requires exactly one mode. Selected copy uses a strict body with a non-empty unique `noteIds` array and `targetSpaceId`, while copy-all requires the strict target-only body and exact `copyAll=true` query. Invalid, repeated, or cross-space selected IDs reject the complete operation before a write; copy-all on an empty source returns an empty array without touching the target.

Bulk movement follows the same strict selected/all mode split with `moveAll=true`. Invalid membership rejects the operation before any write, while move-all on an empty source returns an empty array without touching either space.

Copy and move guards validate IDs, require ownership of both spaces, reject an identical source and target, and require the target to be a Notes space. Single move and copy also verify source-note membership; bulk copy verifies the complete selected set inside its service. The server reads authoritative source content rather than accepting it from the client. A copy receives fresh IDs and timestamps; a move preserves identity and creation timestamps. Both preserve the name, `canBeComplete`, `palette`, items, and their completion states.

Moving to a newly created space is intentionally a safe two-step client flow rather than one server transaction: the space is created empty, then the normal move endpoint runs. If the second request fails, the new space remains empty and the source note remains unchanged.

## Tests

API tests live under [`tests/api/spaces/values/notes/`](https://github.com/hahavenn/better/tree/main/tests/api/spaces/values/notes). Matching unit paths cover service behavior, repository error mapping, and shared ordering helpers; components are covered by Nuxt and Playwright tests.
