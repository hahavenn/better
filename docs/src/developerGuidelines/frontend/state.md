# Frontend state

Shared mutable application state belongs in Pinia. Composables combine stores, expose derived state, package reusable behavior, or own state scoped to one invocation; they never create an implicit shared singleton through module-level refs.

[[toc]]

Apply the shared [resource lifecycle rules](../resourceLifecycle.md) to subscriptions, timers, pending operations, caches and session-owned state. Ownership includes releasing resources and rejecting obsolete asynchronous results, not just clearing visible values.

## Pinia stores

Place stores under `app/stores/<domain>/` and give each store one clear responsibility. A sub-store should own only its state; composition across stores belongs in a parent store or a selector composable so imports do not form cycles.

Stores may also own domain request actions. Components call these actions and decide how the operation affects local UI, focus, dialogs, and loading indicators. Successful store actions update state only when that state is part of the store's declared responsibility.

Pinia state is SSR-safe because it is scoped to the application instance. Do not use ordinary module variables for user, session, or domain data: they are invisible to devtools and may leak between server-rendering requests.

When persisted user state affects the initial HTML or CSS behavior, load it into Pinia during SSR and render the derived attribute or markup in the server response. The client then hydrates the same store state instead of first rendering a default and visibly switching after a request. User settings use this pattern for the root disabled-animation attribute; until an authenticated user's initial request succeeds, the application uses the conservative no-motion state.

Pinia is also appropriate for temporary UI modes when independent sibling branches must read and change the same value. Such a store remains separate from server entity state and exposes an explicit reset when its feature context changes.

## Thematic color

The `themePalette` user preference is persisted in `user_settings`: a registered palette name or `random`, with `neutral` as the default. Settings → Application → Theme color exposes the picker. The existing settings store applies selections optimistically, saves through the settings PATCH endpoint and rolls back on failure.

`app/plugins/themePaletteSync.client.ts` notifies other same-origin tabs after a successful palette save through `BroadcastChannel`. Tabs authenticated as the same user reload the authoritative settings through `fetchSettings({ force: true })`; notifications wait for local loads/saves and do not trigger echo broadcasts. Failed saves and unchanged selections are not broadcast. Random preference synchronizes, while the candidate stays local to each document. The plugin scope owns its channel, watchers and action subscription; browsers without BroadcastChannel keep ordinary local settings behavior.

`app/stores/themePalette.ts` derives the current palette from the settings state. It owns only a random candidate selected from all generated colored palettes (including red, excluding neutral) for the current application/document. Pinia restores that candidate during hydration rather than choosing a different visible client color. Navigation and later mounts retain it; a full reload draws again and may repeat. Re-entering random mode in the same document reuses its candidate. Only the preference is persisted, never the candidate.

`app/components/AppShell.vue` loads authenticated settings during SSR and provides a readonly effective color to both regular pages and the global error screen through `THEME_PALETTE_KEY` from `app/constants/color/themePaletteKey.ts`. Anonymous visitors, logged-out sessions and failed/unloaded settings use neutral. UI primitives consume this general context without importing application stores. A host without the provider keeps the explicit/default control palette. `UiButton`, `UiLinkButton`, `UiInput`, `UiTextArea`, `UiCheckbox`, `UiSelect`, `UiDropdown`, `UiTutorial`, `UiDivider` and `UiCustomScroll` use the theme through `useThematicPalette` (default `true`) using the common reactive `useUiPalette` resolver. Omission or true prefers the injected theme over `palette`; false explicitly restores the ordinary palette and absent providers preserve explicit/default behavior. The empty-state and selection-action wrappers forward the same true default. UiEditableField retains native text styling without a palette prop. UiTutorial applies the resolved palette to its tooltip border. Dropdown keeps its unaccented surface border when neither a thematic nor explicit palette applies and does not propagate its flag to trigger or content. See the [button contract](https://github.com/hahavenn/better/blob/main/app/components/ui/Button/readme.md#thematic-color).

Notes cards can narrow the same presentation context to their own effective palette. Their nullable persisted `palette` follows the application provider when null and overrides it with a fixed catalog name otherwise. The override belongs to the card instance and does not mutate the account's theme preference. Palette selection uses a card-owned optimistic draft and generation guard so an old save cannot refresh a replaced or unmounted owner. The shared `UiPaletteGrid` owns only selection presentation and focus; feature consumers own requests, reset modes and logging.

## Composables

A selector composable can join multiple stores without duplicating their data. For example, `useActiveSpace()` combines the active space ID with the space list and currently loaded full space.

Behavior composables can own state scoped to each invocation, such as a drag-and-drop interaction or loading controller. They may inject state owned by an ancestor component or return computed views over stores.

## Choosing state ownership

| Mechanism            | Use when                                                                                | Lifetime                                                               |
| -------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Component-local ref  | One component instance owns an edit mode, dialog, input, or local loading state.        | Mount to unmount.                                                      |
| Composable-local ref | Each invocation needs its own reusable interaction state.                               | The consumer scope of that invocation.                                 |
| Provide/inject       | One ancestor owns context consumed by its descendant tree.                              | Provider mount to unmount.                                             |
| Pinia store          | Multiple independent or sibling branches share mutable application or feature UI state. | Current application instance, with explicit domain reset where needed. |

A composable is a way to organize Vue logic, not a separate storage lifetime. A ref declared inside the composable function is local to each invocation; a ref declared at module scope is shared by every invocation and behaves like an implicit store without Pinia's lifecycle, SSR isolation, or devtools visibility. Do not use the latter pattern.

The Notes controls, options, content, and note cards are sibling branches rendered by the common space shell. Their add-note and drag modes therefore live in `useNotesUiStore`, while descendant-only refresh and drag-and-drop context remains in provide/inject. See [Notes frontend](../../entities/spaces/notes/frontend.md).

## Reactivity

Use `shallowRef` for primitives and objects that are replaced as a whole. Use `ref` only when consumers rely on deep reactive mutation of nested properties. Prefer computed state over manually synchronized copies when a value can be derived from existing sources.

State exposed for reading should normally use computed values or readonly interfaces, while changes go through explicit store actions or component handlers.

## Exclusive contextual modes

Use `useContextMode` when participating feature modes must share one contextual panel. Its application-instance Pinia controller owns only the active activation and callbacks; feature data stays with its existing owner. `activate()` completes the previous mode or returns `false` while it is blocked. `close()` respects the owner guard, whereas `reset()` and scope disposal force cleanup. Use `capture()` before asynchronous work and check the returned predicate before modifying UI after awaiting a result. `useSelectionContext` supplies this ownership around the independent `useSelection` helper. Session reset releases the controller along with feature stores.

Render `ContextBar` for a simple status and close action, or `SelectionActions` for a selection summary and bulk actions. These components remain visual consumers rather than activation mechanisms. The app installs the shared Escape coordinator once; avoid competing feature Escape handlers that close another layer on the same key event. See [Notes modes](../../entities/spaces/notes/frontend.md#exclusive-contextual-modes) for the current participants and keyboard priority.

## Saved avatar metadata

`app/stores/profile/avatar.ts` owns only the authenticated session’s saved avatar metadata. It deduplicates metadata reads, forwards cookies for SSR and invalidates old reads when the profile accepts a save or the session resets. The profile editor owns prepared files, source blobs and object URLs; unsaved replacements never enter shell state. Camera streams belong to one capture dialog opening and are stopped before passing a frame to the editor.
