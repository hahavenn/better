# Notes frontend

The Notes frontend is the type-specific implementation rendered inside the common workspace shell. It loads the full Notes workspace, renders and mutates notes and values, calculates progress, and coordinates ordering, focus, loading, and settings.

[[toc]]

## Component map

| Component | Responsibility |
| --- | --- |
| `content/notes/index.vue` | Loads and refreshes the full workspace, calculates progress, sorts and normalizes notes, creates notes, and provides refresh and drag-and-drop context. |
| `content/notes/Note.vue` | Renders one note card, editable name, value accordion, add-value form, note actions, deletion confirmation, and drag handle. |
| `content/notes/NoteValue.vue` | Renders completion state and editable text and handles value update, duplication, and deletion. |
| `content/notes/NotePlaceholder.vue` | Renders and focuses the temporary add-note form and restores focus when it closes. |
| `controls/notes/index.vue` | Toggles the add-note mode from the common workspace header. |
| `more/notes/index.vue` | Updates Notes settings and starts the session-only selection or drag modes. |
| `settings/notes/index.vue` | Edits Notes settings while a workspace is being created. |

Every component owns its strings through an adjacent locale JSON file.

## Loading the full workspace

The common workspace list has no type settings or values. `content/notes/index.vue` therefore calls `useWorkspacesStore().fetchFull(activeId)` on mount and whenever the active ID changes.

`useNotesFullWorkspace()` narrows the result of `useActiveWorkspace()` only when `type === "notes"` and full data is present. Until then it returns `null`, allowing components to distinguish the base list item from the full entity.

Initial loading reports failures as errors. A refresh after a successful mutation uses the container's non-blocking loading outline and normally downgrades a refresh failure to a warning because the mutation itself has already succeeded.

## Stores and refresh

`useNotesStore` and `useNotesValuesStore` expose typed create, update, delete, duplicate, copy, and move requests. They do not maintain competing entity collections. After an operation that changes the active workspace, components invoke the refresh function provided by the content root so `useWorkspacesStore.fullWorkspace` remains the single rendered full entity. `useWorkspacesStore.getFull()` reads an external full workspace for destination selection without replacing that rendered entity. Copying to an external workspace leaves the active entity unchanged, copying to another note in the active workspace refreshes it so the copy appears immediately, and moving refreshes it only after the server accepts the operation.

The content root provides two descendant contexts:

- `notesRefreshKey` exposes the full-workspace refresh function to notes and values.
- `notesDragAndDropKey` exposes the current drag state and handlers to note cards.

This avoids threading interaction APIs through every component while keeping ownership in the content root.

## Notes UI store

`useNotesUiStore` owns `isNoteAdding` and `isNoteDragging`, which are shared by the content, controls, more-options, and note-card component branches. They are siblings under the generic `ActiveWorkspace.vue`, so descendant provide/inject cannot connect all consumers without making the common shell aware of Notes.

The store contains only temporary UI modes, remains separate from the stores that perform Note and NoteValue API operations, and resets both flags whenever the active workspace changes. See [Frontend state](../../../developerGuidelines/frontend/state.md) for the ownership rules that distinguish local refs, composables, provide/inject, and Pinia.

## Note selection prototype

The Select action in the Notes workspace menu starts a selection session through the page-wide `useSelectionStore`. While that session is active, every note card exposes a checkbox whose transparent control covers the full card, so clicking anywhere on the note toggles its selection instead of activating nested actions. Each `Note` reads the active mode and determines its own selected state from the shared store using its note ID; the content root only removes IDs that disappear after a refresh. The Notes content root mounts the teleported shared `SelectionActions` host, including for an empty selection (`Selected — 0`), and owns its type-specific actions. The store keeps one array of selected entity IDs because only one selectable list can be active at a time.

Selection is temporary: changing workspace, leaving the page, clearing through the workspace menu or selection indicator, logging out, or ending the session clears it and exits selection mode. The Notes workspace menu places Select all immediately after Select; it can start a session with every current note selected or fill a partial selection. When every current note is selected, that action becomes Clear selection and ends the selection session. The selection indicator's actions dropdown changes checklist mode, copies, moves, duplicates, or deletes the selected IDs atomically, and all actions remain disabled for an empty selection. **Enable checklist** is disabled when every selected note is already completable; **Disable checklist** is disabled when every selected note is already plain, while both remain available for a mixed selection. Enabling sends the captured IDs immediately. Disabling always opens a dedicated confirmation because the server resets completion under every affected note. Success refreshes authoritative data and only then ends selection; failure keeps the selected IDs and relevant retry surface. Duplicate selected follows the same refresh-before-reset lifecycle without confirmation. Delete continues to use the workspace's `deleteNotesWithoutConfirm` setting. Even when every current note is selected, the client sends explicit IDs rather than converting an action into its separately guarded all-notes API mode.

## Progress and expansion

The content root displays progress only when `settings.progressBar` is true. It counts values only from notes whose `canBeComplete` is true.

`Note.vue` uses `settings.defaultExpanded` to choose the initial desktop accordion state. Mobile starts collapsed regardless of the stored value. Changes to the setting are sent as a partial workspace settings patch and followed by a full refresh.

## Creating and editing

The controls component enables add-note mode, which mounts `NotePlaceholder.vue` at the top of the list and focuses its input. The placeholder rejects empty names, shows input loading during creation, and restores focus to the add control when cancelled or removed.

`Note.vue` edits note fields and creates values. `NoteValue.vue` edits text and completion state. These changes are not treated as authoritative optimistic mutations: after success the full workspace is fetched again; on failure controls restore stored state or reopen editing so the user can retry without losing input.

Note deletion uses `UiConfirmDialog` unless `settings.deleteNotesWithoutConfirm` is true. Note-value deletion, including deletion requested with Backspace from the editable field, uses it unless `settings.deleteNoteValuesWithoutConfirm` is true. Focus is restored to an appropriate surviving control after dynamic content is removed.

## Copying and moving to another workspace

The selected-copy action captures complete notes in source display order and opens a destination view with Back, Create, and every other loaded Notes workspace. Selecting an existing target calls the bulk endpoint once, shows loading on that target, blocks overlapping selection mutations, and ends selection only after success; the active source does not need a refresh because copying does not change it. Failure retains the captured selection and destination view for retry. Create stores the same identity-free ordered notes in the workspace-creation preset and uses the normal `/create?type=notes` flow.

The selected-move action reuses that destination flow but sends the captured IDs to the bulk move endpoint. An existing-target success refreshes the source before ending selection. Create stores a type-owned `moveNotes` post-action; after workspace creation it moves the full captured collection atomically. If this second request fails, the created workspace stays empty and the source notes remain unchanged.

The note actions dropdown switches to an internal copy or move view following the mobile language-menu pattern. Both contain Back, Create workspace, and every other loaded workspace whose type is `notes`, in that order; Create workspace remains available when the target list is empty. Closing the dropdown resets it to the outer actions view.

Selecting an existing target calls the corresponding dedicated endpoint with only `targetWorkspaceId`. The selected button reports loading and all target choices are blocked until the request finishes. Copy success closes the dropdown and leaves the source workspace unchanged. Move success closes the dropdown and refreshes the source through `notesRefreshKey`; the selected control remains pending through that refresh. Either failure leaves its target view open for retry without optimistic entity changes.

Create uses the Notes-owned `toCreationPreset` mapper to build an independent, normalized snapshot of one or several notes, stores the resulting generic preset in `useWorkspaceCreationStore`, and navigates to `/create?type=notes`. IDs, relations, ordering, and timestamps that must be generated for the new workspace are `null`; source order, content, and completion states are preserved.

The query preselects Notes but does not lock the type select. The snapshot is sent through the existing atomic nested creation contract only if Notes is still selected; selecting another type excludes it, while returning to Notes before submission applies it again. The memory-only preset is cleared on success, route leave, logout, and session termination. It does not survive refresh, although the query continues to preselect Notes in the now-empty form.

Move-to-Create stores a mutually exclusive generic post-action envelope whose opaque data is produced by `Note.vue` and interpreted by the registered Notes component. The normal creation request first creates an empty workspace. `CreateWorkspace` reports the created id and selected type to the page; if it still matches the action type, the page mounts the Notes post-creation component from the generic registry and keeps the create control pending. That component calls the normal move endpoint, owns localized success and partial-failure feedback, and reports completion without exposing note semantics to the page or common creation store. Changing the type skips the action and performs ordinary creation. If the move fails after creation, the source remains authoritative, the new active workspace remains empty, and the user can return to the source and retry. The action has the same memory-only reset lifecycle as the copy preset.

## Copying and moving note values

The value actions menu opens a two-level destination picker. Its first level lists every loaded Notes workspace and marks the current one with bold text, a leading chevron and an accessible `Current:` prefix. Selecting the current workspace uses the already rendered full entity; selecting another workspace calls the non-mutating `getFull()` only at that moment. The dropdown panel shows the shared blocking loading outline during this read and during the final mutation; while blocked it cannot be closed through its trigger, Escape, outside interaction, scroll, or viewport-width changes.

The second level names the selected workspace, provides Back, and lists its notes. The source note is omitted only for the current workspace. Null names render as `Untitled` without extra disambiguation, and an empty target list has an explicit empty state. Closing the dropdown resets it to the workspace level; a failed read remains retryable at that level, while a failed mutation remains retryable in the note list.

Copy-to-Create stores a normalized creation preset containing one untitled note with `canBeComplete: false` and a non-completed value copy. Move-to-Create reuses the Notes post-creation component: workspace creation completes first, then the move endpoint creates the untitled target note and moves the value atomically. A second-step failure leaves the new workspace empty and the source unchanged.

## Note ordering

The content root derives display order with `NotesHelper.sortByAfterId`. After fetching, it calculates and silently applies any updates needed to turn divergent `afterId` links into the displayed linear chain.

`useNotesDragAndDrop()` manages pointer preview and keyboard movement. Reorder controls appear when drag mode is enabled. Dropping persists the resulting predecessor links, then refreshes the full workspace to confirm server state.

New notes are created as list heads. The previous first note is relinked immediately so the newly created note stays visually first before the later normalization pass.

## Loading and accessibility

Mutations affecting the Notes region use the nearest `UiContainer` loading API. Blocking operations prevent conflicting interaction; background reloads keep the content usable. Local submit controls also expose their own loading state when the user is waiting on that specific action.

The notes list has an accessible heading, progress exposes labelled value text, note selection and completable values use checkbox semantics, icon-only controls have labels, and reorder is available by keyboard as well as pointer drag-and-drop.

See [Note](./note.md), [Note value](./noteValue.md), and the [frontend accessibility guide](../../../developerGuidelines/frontend/accessibility.md).
