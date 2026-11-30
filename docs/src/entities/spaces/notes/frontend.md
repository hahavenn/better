# Notes frontend

The Notes frontend is the type-specific implementation rendered inside the common space shell. It loads the full Notes space, renders and mutates notes and items, calculates progress, and coordinates ordering, focus, loading, and settings.

[[toc]]

## Component map

| Component                           | Responsibility                                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content/notes/index.vue`           | Loads and refreshes the full space, calculates progress, sorts and normalizes notes, creates notes, owns one-note item-selection state, and provides refresh and drag-and-drop context. |
| `content/notes/Note.vue`            | Renders one note card, editable name, item accordion, add-item form, note and bulk-item actions, deletion confirmation, and drag handle.                                                |
| `content/notes/NoteItem.vue`        | Renders either selection or completion state and editable text and handles item update, duplication, and deletion.                                                                      |
| `content/notes/NotePlaceholder.vue` | Renders and focuses the temporary add-note form and restores focus when it closes.                                                                                                      |
| `controls/notes/index.vue`          | Toggles the add-note mode from the common space header.                                                                                                                                 |
| `more/notes/index.vue`              | Updates Notes settings and starts the session-only selection or drag modes.                                                                                                             |
| `settings/notes/index.vue`          | Edits Notes settings while a space is being created.                                                                                                                                    |
| `tutorial/notes/index.vue`          | Supplies the localized Notes-specific tutorial steps and advances after confirmed note creation.                                                                                        |

Component-owned strings live in adjacent locale JSON files. The shared **Add note** label used by the header and mobile footer lives in the global locale catalog.

The note card keeps its editable name and completion count in the header, followed by compact expand/collapse and note-menu buttons at the upper right. Both header buttons retain their thematic borders and use transparent resting backgrounds; interactive and disabled states keep the shared button behavior. The bottom row contains only a full-width add-item button with rounded corners. The name wraps within the remaining header width while the count and buttons keep their width, including in empty notes. The expand/collapse and add-item buttons use the shared thematic palette by default, as does the attachment button in the item-creation form. The menu trigger and panel use the shared default thematic palette, keeping the trigger and panel outline on the same thematic palette; non-destructive menu buttons and its checklist-mode checkbox also use the thematic palette with transparent resting backgrounds. The checkbox keeps its checkmark and border even when checked; interaction and disabled fills remain unchanged, and deletion explicitly disables thematic coloring and retains its red palette and explicitly configured red icon. The note menu aligns its right edge with its trigger and prefers opening below the header, using the dropdown's viewport-aware sizing and vertical fallback when necessary. Note-selection, item-selection and item-completion checkboxes also use the thematic palette by default; selection overlays and completion behavior stay unchanged.

## Interactive tutorial

The Notes tutorial targets the real add-note control, note form, note menu, add-item action, item form, Add attachment button, item row and item menu. Immediately after the item-form step, an informational attachment step explains supported file types, drag-and-drop, clipboard paste and automatic upload. Its Next action advances without opening the file picker or requiring a file. The upload panel has no tutorial step. Conditional targets after the first step are optional so the sequence remains valid when a user closes a form or existing content is absent. The common coordinator appends the space-menu step and the switcher step when more than one space exists.

Creating a note is asynchronous: the content root emits `NOTE_CREATED` through the local space tutorial channel only after creation succeeds, the authoritative full-space refresh succeeds and the new DOM is rendered. The renderless provider translates that event into advancement from the note-form step. Normal Notes behavior remains authoritative; the tutorial neither creates demonstration data nor bypasses requests.

## Loading the full space

The common space list has no type settings or values. `content/notes/index.vue` therefore calls `useSpacesStore().fetchFull(activeId)` on mount and whenever the active ID changes.

`useNotesFullSpace()` narrows the result of `useActiveSpace()` only when `type === "notes"` and full data is present. Until then it returns `null`, allowing components to distinguish the base list item from the full entity.

Initial loading reports failures as errors. A refresh after a successful mutation uses the container's non-blocking loading outline and normally downgrades a refresh failure to a warning because the mutation itself has already succeeded.

## Stores and refresh

`useNotesStore` and `useNoteItemsStore` expose typed create, update, delete, duplicate, copy, and move requests for individual entities and supported batches. They do not maintain competing entity collections. After an operation that changes the active space, components invoke the refresh function provided by the content root so `useSpacesStore.fullSpace` remains the single rendered full entity. `useSpacesStore.getFull()` reads an external full space for destination selection without replacing that rendered entity. Copying to an external space leaves the active entity unchanged, copying to another note in the active space refreshes it so the copy appears immediately, and moving refreshes it only after the server accepts the operation.

The content root provides two descendant contexts:

- `notesRefreshKey` exposes the full-space refresh function to notes and items.
- `notesDragAndDropKey` exposes the current drag state and handlers to note cards.

This avoids threading interaction APIs through every component while keeping ownership in the content root.

## Notes UI store

`useNotesUiStore` owns the shared add, drag, expansion, and delete-all-confirmation UI state used by the content, controls, more-options, and note-card component branches. They are siblings under the generic `ActiveSpace.vue`, so descendant provide/inject cannot connect all consumers without making the common shell aware of Notes.

The store contains only temporary UI modes, remains separate from the stores that perform Note and NoteItem API operations, and resets its state whenever the active space changes. See [Frontend state](../../../developerGuidelines/frontend/state.md) for the ownership rules that distinguish local refs, composables, provide/inject, and Pinia.

The Notes-specific entries in the space menu follow the same thematic and transparent-resting presentation, including all five settings checkboxes; delete-all explicitly uses the red palette for its text, icon and interaction states.

The separator between Notes actions and settings in the space dropdown uses the default thematic palette, matching the common space-menu section dividers.

## Note selection

The Select action in the Notes space menu starts a selection session through the page-wide `useSelectionStore`. While that session is active, every note card exposes a checkbox whose transparent control covers the full card, so clicking anywhere on the note toggles its selection instead of activating nested actions. Each `Note` reads the active mode and determines its own selected state from the shared store using its note ID; the content root only removes IDs that disappear after a refresh. The Notes content root mounts the teleported shared `SelectionActions` host, including for an empty selection (`Selected — 0`), and owns its type-specific actions. The store keeps one array of selected entity IDs because only one selectable list can be active at a time. Both note and item selection hosts use the default thematic palette for their count/reset buttons and the divider between them. Buttons keep transparent resting backgrounds and thematic interactive fills, while the gradient outline stays independent. Dropdown buttons and copy/move destination controls also use the thematic default, retaining transparent resting backgrounds; deletion explicitly disables thematic coloring and uses red with its icon fixed to red active.

Selection is temporary: changing space, leaving the page, clearing through the space menu or selection indicator, logging out, or ending the session clears it and exits selection mode. The Notes space menu places Select all immediately after Select; it can start a session with every current note selected or fill a partial selection. When every current note is selected, that action becomes Clear selection and ends the selection session. The selection indicator's actions dropdown changes checklist mode, copies, moves, duplicates, or deletes the selected IDs atomically, and all actions remain disabled for an empty selection. **Enable checklist** is disabled when every selected note is already completable; **Disable checklist** is disabled when every selected note is already plain, while both remain available for a mixed selection. Both actions send the captured IDs immediately without confirmation. Disabling resets completion under every affected note. Success refreshes authoritative data and only then ends selection; failure keeps the selected IDs and relevant retry surface. Duplicate selected follows the same refresh-before-reset lifecycle without confirmation. Delete continues to use the space's `deleteNotesWithoutConfirm` setting. Even when every current note is selected, the client sends explicit IDs rather than converting an action into its separately guarded all-notes API mode.

## Clearing all notes

The Notes space menu exposes **Delete all notes** with the `delete_sweep` icon and disables it when the loaded space is empty. The action always opens a dedicated danger confirmation, even when `deleteNotesWithoutConfirm` is true; that setting applies only to deleting an individual note or an explicit selection. The menu sends the request through the shared Notes UI store, while the stable content root owns the teleported dialog and the delete lifecycle so closing the dropdown cannot unmount the retry surface. Confirmation calls the explicit `?deleteAll=true` API mode, blocks the Notes region during the request and authoritative refresh, prevents repeated confirmation, and resets note selection after success. Failure leaves the dialog, current data, and selection available for retry.

## Exclusive contextual modes

Note selection, one-note item selection and drag mode use the application-owned `useContextModeStore`. Starting a mode completes the previous owner through its cleanup; there is one contextual panel and no restoration stack. `useSelectionContext` adapts the pure selection helper, while `useContextMode` binds each activation to its scope with a distinct ownership token. Pending selection mutations and persisted reordering block user closing and replacement; space changes, unmount and session reset force cleanup. Async completions validate their captured activation before touching replacement UI.

`ContextBar` supplies only the teleported visual shell, active outline, slot, divider and guarded close button. `SelectionActions` adds its selection summary, actions dropdown and Delete ownership. Notes render the drag status directly inside `ContextBar`; no extra drag-panel component is required. The panel stays visible between gestures; its close button ends drag mode without reverting saved moves.

The app installs one capture-stage Escape coordinator. An open dialog, dropdown or expanded select owns the first Escape, and editors keep their own key handling. Otherwise Escape cancels an in-progress native drag while retaining drag mode, then a later press ends the mode, and only a subsequent press exits fullscreen. Held-key repeats do not dismiss successive layers. Drag cancellation, mode release and scope disposal remove the ghost and local preview; stale saves cannot continue a patch chain after the owning space is gone. Fullscreen reserves a top row for the panel so controls and drag handles stay accessible.

## Note item selection

Each note actions menu can start an empty **Select items** session or select every current item immediately. The Notes content root owns one invocation-local `useSelectionContext()` instance plus the active note ID, backed by the shared exclusive-context controller and item IDs cannot leak into the page-wide note selection store. Starting item selection completes note selection or drag mode; starting it in another note replaces the previous item session. A pending selection operation blocks ordinary replacement. Space changes and unmounts reset both the IDs and active note.

Only the active note receives the existing animated gradient outline and mounts `SelectionActions`. Its item rows replace completion checkboxes or bullets with selection checkboxes and replace editable controls with selection text. Selecting a row does not darken its background. The note expands when the mode starts, its expand control remains usable, and its add-item controls remain visible but disabled. When every item is selected, **Select all items** becomes **Clear selection** and ends the mode.

The actions host duplicates, copies, moves, or deletes the explicit selected IDs. Copy and move use the same two-level space-then-note destination picker as a single item and can also continue through normal space creation. Existing-target operations are sent as one batch request; duplicate, move, and same-space copy refresh the authoritative active space before reset, while an external copy can finish without replacing it. Delete follows `deleteNoteItemsWithoutConfirm`. Every server batch validates that all IDs belong to the source note and executes atomically. Success ends the selection only after the required refresh; failure retains the selected IDs and current retry view.

## Progress and expansion

The content root displays progress only when `settings.progressBar` is true. It counts items only from notes whose `canBeComplete` is true. The shared progress bar enables its local completion celebration: a valid transition to 100% launches bounded random confetti above neighboring content, and returning below 100% rearms the next completion. An initially complete space does not celebrate. Effective reduced motion suppresses the burst entirely.

`Note.vue` uses `settings.defaultExpanded` to choose the initial accordion state on mobile, tablet, and desktop. Changes to the setting are sent as a partial space settings patch and followed by a full refresh.

## Creating and editing

After the full entity loads, a space without notes shows the shared `EmptyStateAction` as a card-shaped button with a dashed outline, a plus icon, explanatory text, and the stable `note.create.open` action target. This button uses the shared thematic palette by default; its localized secondary text is supplied separately as `actionLabel`. It occupies the normal first grid position on mobile and is centered in the available content area from the `48rem` tablet breakpoint onward. Activating it mounts the existing `NotePlaceholder.vue` form in the same responsive position and focuses its input. The creation input also uses the thematic palette by default, so its outline, embedded submit button and check icon follow the shared thematic palette. The header add-note button also uses the thematic palette by default, keeping its transparent resting background and the same add-note mode toggle; when notes exist, the placeholder remains at the top of the list. The placeholder trims names and submits `null` for an empty name, shows input loading during creation, and restores focus to the originating add control when cancelled or removed. Successful creation replaces the empty state with the normal grid, while deleting the last note restores it.

Note names, item text and attachment captions use `UiEditableField` to edit the native text element in place on one click. Text styling is retained without a textarea or field border. Enter or loss of focus saves immediately; Shift+Enter inserts a line break and Escape cancels. Empty note names retain a clickable line and localized accessible label; clearing a name persists `null`. View-mode URLs open normally, surrounding text starts editing the entire item, and the Edit menu handles link-only items. Editing exposes plain text; view-mode links are restored after save or cancellation. Recoverable save failures restore the draft after loading ends only for the same active entity; cancelled and session-ending requests do not reopen editors.

Deleting an individual note or an explicit selection uses `UiConfirmDialog` unless `settings.deleteNotesWithoutConfirm` is true; delete-all remains independently guarded as described above. Every note item exposes a dedicated trash button before its actions dropdown. The inline trash button, menu deletion and bulk deletion explicitly disable thematic coloring and retain red; the inline icon is fixed to red active. The trash and actions controls stay visible on devices without hover and reserve their layout width while hidden until row hover, keyboard focus, or an open dropdown on devices with hover. The trash button and deletion requested with Backspace from the editable field share the same flow: they use `UiConfirmDialog` unless `settings.deleteNoteItemsWithoutConfirm` is true. Focus is restored to an appropriate surviving control after dynamic content is removed.

## Copying and moving to another space

The selected-copy action captures complete notes in source display order and opens a destination view with Back, Create, and every other loaded Notes space. Selecting an existing target calls the bulk endpoint once, shows loading on that target, blocks overlapping selection mutations, and ends selection only after success; the active source does not need a refresh because copying does not change it. Failure retains the captured selection and destination view for retry. Create stores the same identity-free ordered notes in the space-creation preset and uses the normal `/create?type=notes` flow.

The selected-move action reuses that destination flow but sends the captured IDs to the bulk move endpoint. An existing-target success refreshes the source before ending selection. Create stores a type-owned `moveNotes` post-action; after space creation it moves the full captured collection atomically. If this second request fails, the created space stays empty and the source notes remain unchanged.

Each item actions menu uses the thematic palette on its non-destructive buttons and download link, including copy/move destination choices, with transparent resting backgrounds; its deletion button uses red. The inline item-menu trigger also opts into the thematic palette, including its inherited icon, while keeping its transparent resting background. The panel and row styling remain independently configured.

The note actions dropdown switches to an internal copy or move view following the mobile language-menu pattern. Both contain Back, Create space, and every other loaded space whose type is `notes`, in that order; Create space remains available when the target list is empty. Closing the dropdown resets it to the outer actions view.

Selecting an existing target calls the corresponding dedicated endpoint with only `targetSpaceId`. The selected button reports loading and all target choices are blocked until the request finishes. Copy success closes the dropdown and leaves the source space unchanged. Move success closes the dropdown and refreshes the source through `notesRefreshKey`; the selected control remains pending through that refresh. Either failure leaves its target view open for retry without optimistic entity changes.

Create uses the Notes-owned `toCreationPreset` mapper to build an independent, normalized snapshot of one or several notes, stores the resulting generic preset in `useSpaceCreationStore`, and navigates to `/create?type=notes`. IDs, relations, ordering, and timestamps that must be generated for the new space are `null`; source order, content, and completion states are preserved.

The query preselects Notes but does not lock the type select. The snapshot is sent through the existing atomic nested creation contract only if Notes is still selected; selecting another type excludes it, while returning to Notes before submission applies it again. The memory-only preset is cleared on success, route leave, logout, and session termination. It does not survive refresh, although the query continues to preselect Notes in the now-empty form.

Move-to-Create stores a mutually exclusive generic post-action envelope whose opaque data is produced by `Note.vue` and interpreted by the registered Notes component. The normal creation request first creates an empty space. `CreateSpace` reports the created id and selected type to the page; if it still matches the action type, the page mounts the Notes post-creation component from the generic registry and keeps the create control pending. That component calls the normal move endpoint, owns localized success and partial-failure feedback, and reports completion without exposing note semantics to the page or common creation store. Changing the type skips the action and performs ordinary creation. If the move fails after creation, the source remains authoritative, the new active space remains empty, and the user can return to the source and retry. The action has the same memory-only reset lifecycle as the copy preset.

## Copying and moving note items

The item actions menu opens a two-level destination picker. Its first level lists every loaded Notes space and marks the current one with bold text, a leading chevron and an accessible `Current:` prefix. Selecting the current space uses the already rendered full entity; selecting another space calls the non-mutating `getFull()` only at that moment. The dropdown panel shows the shared blocking loading outline during this read and during the final mutation; while blocked it cannot be closed through its trigger, Escape, outside interaction, scroll, or viewport-width changes.

The second level names the selected space, provides Back, and lists its notes. The source note is omitted only for the current space. Null names render as `Untitled` without extra disambiguation, and an empty target list has an explicit empty state. Closing the dropdown resets it to the space level; a failed read remains retryable at that level, while a failed mutation remains retryable in the note list.

Copy-to-Create stores a normalized creation preset containing one untitled note with `canBeComplete: false` and a non-completed item copy. Move-to-Create reuses the Notes post-creation component: space creation completes first, then the move endpoint creates the untitled target note and moves the item atomically. A second-step failure leaves the new space empty and the source unchanged.

Selected-item copy and move reuse the same destination model but send the captured IDs together. Copy-to-Create normalizes every selected item into one untitled note in source order. Move-to-Create stores a `moveNoteItems` post-action; after creating the empty space, the Notes post-creation component moves the complete selected collection into one generated untitled note in a single transaction. A second-step failure leaves every source item in place.

## Note ordering

In desktop drag mode, each note exposes an outlined handle with a transparent resting background. Its border and drag-indicator icon inherit the shared thematic palette; the icon does not pin itself to the note card's neutral palette. Native dragging and the Alt + arrow keyboard alternative retain the same behavior.

The content root derives display order with `NotesHelper.sortByAfterId`. After fetching, it calculates and silently applies any updates needed to turn divergent `afterId` links into the displayed linear chain.

`useNotesMasonry()` keeps that linear DOM order while assigning cards to the rendered responsive columns from left to right. It measures each card and gives it a CSS Grid row span, so later cards in the same logical column sit directly below it instead of inheriting empty space from a taller card in a neighboring column. Resize and child-list observers recalculate the layout when a card expands, the viewport crosses a column breakpoint, or notes are created, removed, or reordered. The ordinary row grid remains the progressive fallback when the required browser observers are unavailable.

The note grid changes to two, three, four and five logical columns at `41rem`, `58rem`, `80rem` and `99rem` respectively (656, 928, 1280 and 1584 CSS pixels with a 16 px root font). Below `41rem` it has one column. These are Notes-specific thresholds; shared tablet/desktop breakpoints remain `48rem`/`80rem`. The empty-state layout remains a single card, centered from `48rem`.

`useNotesDragAndDrop()` manages pointer preview and keyboard movement. Reorder controls appear when drag mode is enabled. Left and right move by one linear position; up and down move by one logical row, using the rendered column count even though masonry columns can have different accumulated heights. Dropping persists the resulting predecessor links, then refreshes the full space to confirm server state.

The header control and empty-state action create list heads. The previous first note is relinked immediately so the newly created note stays visually first before the later normalization pass. On mobile, a normal **Add note** button below the complete masonry grid opens the same form at the end. That path sends the current tail as `afterId` and leaves the head unchanged, so the new note remains last after reload. The footer is omitted for an empty space and outside mobile, while an already-open bottom form survives resizing. Only one creation form is open at a time, its insertion point is blocked during submission, and errors retain the draft. The bottom form uses a `div` outside the list, lets native input focus reveal it above the mobile keyboard, and returns focus to its footer button after success or cancellation; the header is the fallback after resizing. Late results after a space change or unmount cannot relink, refresh, close, or clear pending state in the replacement space.

## Loading and accessibility

Mutations affecting the Notes region use the nearest `UiContainer` loading API. Blocking operations prevent conflicting interaction; background reloads keep the content usable. Local submit controls also expose their own loading state when the user is waiting on that specific action.

The notes list has an accessible heading, progress exposes labelled text, note and item selection and completable items use checkbox semantics, icon-only controls have labels, and reorder is available by keyboard as well as pointer drag-and-drop.

See [Note](./note.md), [Note item](./noteItem.md), and the [frontend accessibility guide](../../../developerGuidelines/frontend/accessibility.md).

## File items and application-owned transfers

`Note.vue` owns note-card drops, clipboard-file attachment and the add-item form. Its Notes AttachmentMenu wrapper connects the generic shared menu to capture, upload destination, tutorial and action logging. The input stays mounted while attachment controls are busy. `NoteItemFile.vue` owns original viewing/playback and asks the session-owned preview store for a canvas result when visible. `NoteItem.vue` retains caption editing and all existing item actions, including a download link for file variants.

`app/stores/uploads/index.ts` owns the generic transfer queue independently of the routed Notes content. The Notes browser consumer owns attachment endpoints, destination context, completion refresh and navigation; the common queue and shared `UploadsPanel.vue` use only its registered capabilities. The panel is mounted once in the application shell. File publication refreshes the destination only while that space is active; a late response cannot replace another displayed full space. The Notes upload-focus store and both generic upload/preview stores participate in the central session reset. See [Files in Notes](./files.md) for integration, states, scheduling, recovery and deployment requirements.

## Recording ownership

`app/stores/spaces/values/notes/recordings/` owns session-scoped recording descriptors and nonreactive media resources. The client plugin restores local audio drafts when authentication is ready; restore never requests a microphone. The Notes RecordingDrafts and CaptureDialog components coordinate actions with this owner. Shared AttachmentMenu emits file/capture intent, and shared MediaCaptureDialog borrows a stream and emits controls without importing Notes state. Generic media duration formatting and PNG clipboard conversion live under `app/utils/media/`.

Audio recovery utilities use an explicitly created account owner, ordered PCM checkpoints and Web Locks when available. Normal pause flushes; discard, session reset and late asynchronous completion release media. Note actions update draft destinations on moves and remove drafts after confirmed destination deletion. The recording owner participates in the central session reset before upload/preview cleanup. See [Files in Notes](./files.md#audio-recording-and-local-drafts) for persistence guarantees and platform boundaries.

`NoteItem.vue` owns separate clipboard actions for text and images. It loads originals through the session-aware request wrapper and uses the shared PNG copier; the generic Button only owns layout. Temporary draft/upload IDs use the browser-backed createLocalId helper, not a client UUID dependency.
