# Space frontend

The space frontend separates collection state, active selection, local display order, common space UI, and type-specific UI. Common components operate on `SpaceBase`; a type content component loads and consumes `SpaceFull` when its nested settings and values are needed.

[[toc]]

## Data flow

```text
space API
     ↓
useSpacesStore ───── space list + one full space
     │                              │
     │                    useActiveSpaceStore
     │                         active ID
     └──────────────┬───────────────┘
                    ↓
           useActiveSpace()
                    ↓
            ActiveSpace.vue
                    ↓
       type component registries
```

`useActiveSpace()` returns the loaded full space when its ID matches the active ID. Otherwise it falls back to the matching base item from the list. Consumers that require type settings or values use a type-specific narrowing composable, such as `useNotesFullSpace()`.

## Common components

| Component              | Responsibility                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SpacesTabList.vue`    | Renders desktop tabs with a space-list dropdown or a mobile select, switches the active space, groups pinned and regular spaces, and coordinates pointer and keyboard reordering.                |
| `ActiveSpace.vue`      | Renders common name and description editing, pinning, deletion protection, fullscreen mode, duplication, deletion, and the registered type controls, options, content, and tutorial coordinator. |
| `CreateSpace.vue`      | Collects common fields, base settings, type, and type settings; creates the space, refreshes the list, and selects the created entity.                                                           |
| `SpaceBaseOptions.vue` | Edits the shared creation-time `baseSettings` model: pinning and deletion protection.                                                                                                            |
| `SpaceOptions.vue`     | Selects the type settings component and initializes the model from the type's shared defaults.                                                                                                   |
| `SpacesActions.vue`    | Opens the creation dialog beside the space switcher.                                                                                                                                             |
| `EmptySpace.vue`       | Opens creation for signed-in users and sends guests to sign-in.                                                                                                                                  |

Common components live in [`app/components/spaces/`](https://github.com/hahavenn/better/tree/main/app/components/spaces).

The name and description in `ActiveSpace.vue` use `UiEditableField` to edit their native text elements on one click, preserving text styling without a field border or background. Enter or loss of focus immediately saves changed text; Shift+Enter adds a line break and Escape cancels. The empty name retains a clickable line with a localized accessible label. Cleared names and descriptions persist as `null`. Pending saves prevent repeated submissions; recoverable failures restore the draft after loading ends, only for the same active space. Cancelled and session-ending requests do not reopen editors. The main space-menu content buttons, documentation link and settings checkboxes use the thematic palette by default with transparent resting backgrounds; checkbox checkmarks and borders remain visible when checked, while interaction and disabled fills retain their normal behavior. The separators between space-menu sections also use the thematic palette by default. The header menu trigger also uses the thematic palette with a transparent resting background; its panel keeps its independently configured appearance. Both the **Delete space** entry at the end of the Actions section and the separate header deletion button explicitly disable thematic coloring and use red for text, icon and interactive states. The header deletion button is hidden below `48rem`; the menu entry is available on every screen size. Its dangerous confirmation, including the current-password variant, also retains red.

Space creation, modification and archive metadata in the actions menu uses the shared DateTimeDisplay component with relative labels enabled by the consumer. Date order, hour cycle, seconds, timezone and relative visibility follow account preferences; timestamps remain canonical UTC strings in entities and sorting. See [date and time preferences](../user.md#date-and-time).

## Fullscreen and contextual panels

Fullscreen belongs to the active space and is cleared when that space changes or unmounts. While active, a bordered exit button appears before the registered type controls. Desktop shows its fullscreen-exit icon and label; tablet and mobile show the icon with an accessible name and tooltip. Activating it exits fullscreen, preserves any selection or drag context, and returns focus to the space-menu trigger.

`ContextBar` remains fixed near the top. In fullscreen, the layout reserves a row while a contextual panel is mounted, keeping it above the space controls and note handles. Outside fullscreen it returns below the application header. The application Escape coordinator gives open overlays and editors priority, then the active contextual interaction, before the common fullscreen shortcut. See [Notes frontend](./notes/frontend.md#exclusive-contextual-modes) for the participating Notes modes.

## Space creation dialog

The **Create** button beside ordinary tabs and the signed-in empty state open `CreateSpace.vue` over the current home page. Both use `space.create.open`. The dialog fills the screen below 48rem. For guests the empty state links to authentication with a localized home return URL containing `create=1`. Home consumes this flag once, preserving other query parameters and the hash.

A type panel can expose a reactive `isValid` boolean through `SpaceOptions` to disable **Create** and block submission. The default is valid. Passwords keeps both secret fields local and requires an exact, nonempty match while master protection is enabled.

Cancel, Escape and the close button release the form without changing the active space. Submission locks the dialog against repeated actions. A failed create request keeps the form available for retry. After success the dialog refreshes the list without activating the destination. A failed list read is retried once. If the destination is still absent, a warning tells the user to reload and any follow-up transfer is withheld.

`useSpaceCreationStore` holds either a type-owned creation preset `{ type, values }` or a pending post-creation action `{ type, data }`. The dialog fixes the type for transfers. The registered action component owns the request and reports completion before activation. A transfer requiring a live source can instead pass a local callback to the dialog. The source stays mounted during creation. Closing the form, leaving home or ending the session clears temporary creation state. Reloading the page restores the active space and drops the form.

Before activating the destination, the dialog stores a validated `{ spaceId, type }` tutorial offer in the current tab's `sessionStorage`. Only the matching active space consumes it. Ordinary switching and duplication do not create an offer.

### Creation tutorial

`SpaceCreationTutorial.vue` displays the tour offer inside the dialog after account settings load. Accepting, declining or manually starting saves `acknowledgedSpaceCreationTutorial: true` through the account settings API before closing the offer or starting the tour. A failed save leaves the offer available for retry. Acknowledgement persists across sessions and devices and is independent of the type tutorial offered inside the created space. The permanent **How do I create a space?** button allows a fresh run at any time while the form and settings are idle.

The tour explains the concept of a space, optional name and description, base settings, type selection, optional type settings, and explicit creation. It explains that the type cannot change after creation and that further spaces may use the same or another type; it does not list the current types. All steps are informational: Next never toggles a setting or submits the form. The type step disables Next until a type is selected; selecting one advances that step, while an initially selected type allows Next immediately. The settings step is skipped when that type has no settings block. Finish closes the tour and leaves submission to the real Create button.

Closing the tour preserves entered values. Closing the dialog, leaving home, starting creation, resetting settings or ending/changing the authenticated session closes the offer and tour and invalidates pending starts, so a late acknowledgement cannot reopen them. Stable targets live in `app/constants/spaces/tutorialTargets/creation.ts`; the common coordinator does not inspect concrete type settings. After successful creation, the existing type-specific offer still follows its separate acknowledgement contract.

## Type component registries

Space types use seven optional UI registries.

```text
ActiveSpace.vue
├── controls/_.ts  → header controls
├── information/_.ts → read-only menu information
├── more/_.ts      → options dropdown content
├── content/_.ts   → main space content
└── tutorial/_.ts  → renderless type tutorial steps

create.vue
├── CreateSpace.vue
│   └── settings/_.ts  → type creation panel
└── creation/_.ts      → post-creation action
```

Each registry independently maps known space types to components; the key sets do not have to match. Missing optional UI produces no output; common components do not branch on type-owned settings or values. See [How to add a new space type](../../developerGuidelines/howToAddSpaceType.md#_9-implement-the-frontend) for the centralized implementation and registration rules.

Common duplication support comes from the shared `SPACE_TYPE_CAPABILITIES` registry rather than component presence. `ActiveSpace.vue` hides unsupported duplication and guards a stale or repeated click before dispatch. The server checks support independently; a stale client receiving `422` shows a localized refusal without an additional generic toast. Cancellation and session-ending `401` remain owned by the common request lifecycle.

## Interactive tutorials

The need for a type tutorial must be decided explicitly during idea formation using the [capability catalog](../../developerGuidelines/howToAddSpaceType.md#space-capability-catalog). A provider is optional, while every type must have a user guide. The common creation-form tutorial is a separate feature.

`SpaceTutorial.vue` is the common coordinator for a registered type tutorial. It validates and consumes the post-creation marker, renders the non-modal `UiActionPrompt`, acknowledges the space type in `user_settings`, composes type steps with the common space-menu, optional switcher and final Create workspaces steps, and exposes manual restart to `ActiveSpace.vue`. Accepting, declining or manually starting acknowledges the type; acknowledgement suppresses later automatic offers across sessions and devices but never removes the menu action.

The switcher step counts only spaces visible in the current mode. The archive omits the creation step. Outside the archive, the final common step explains that **+ Create** creates workspaces, including when only one space exists. It targets the real creation button and never activates it on Next/Finish; it is optional when the button is hidden, such as fullscreen mode.

Type providers under `tutorial/<type>/` are renderless and own only localized feature steps. Stable `data-tutorial-target` values attach steps to real controls, and the common engine keeps those controls interactive, centers the tooltip through available scrolling after step changes or input focus, fits it to the visible viewport above the keyboard and reports a missing required target through an error toast. `ActiveSpace.vue` provides a local event channel so type content can confirm an asynchronous rendered result without introducing tutorial methods into stores or type requests into the common coordinator.

## Stores

### Space data

[`useSpacesStore`](https://github.com/hahavenn/better/blob/main/app/stores/spaces/index.ts) owns the space list and at most one loaded full space. It provides list and full fetches plus create, update, delete, and duplicate requests. The initial list resolves the requested space against the signed-in user’s spaces.

The store does not optimistically rewrite every representation after a mutation. Feature components refetch the list or full entity when they need authoritative data.

### Active selection

[`useActiveSpaceStore`](https://github.com/hahavenn/better/blob/main/app/stores/spaces/active.ts) owns only the active ID. Keeping selection separate avoids a store cycle. `useActiveSpace()` performs the join with space data.

Home keeps the active ID in `?space=<id>` with a history replacement that preserves other query parameters and the hash. A reload restores the requested space when available. Empty, repeated and unknown IDs fall back to the most recently updated unarchived space. With no requested ID, home keeps a valid unarchived choice or uses the same fallback. A valid archived ID opens the archive directly. A newer tab selection wins over a pending list request. An empty list clears the parameter. A failed initial read leaves the URL intact.

### Archive mode

**Archive space** in the space menu moves the current space out of the ordinary tabs without confirmation. After a successful write, the next visible tab opens, falling back to the previous tab. The usual success notification follows user preferences. If no ordinary tabs remain, the empty state offers creation and access to the archive. A failed write keeps the selection in place.

The archive button beside **Create** shows the count and disappears when the archive is empty. It opens the most recently archived space. The tab strip, dropdown and mobile select show archived spaces in descending `archivedAt` order. The header shows an **Archived** marker before the type controls. Editing stays available. Pin controls and manual reordering are unavailable. Transfer pickers exclude other archived spaces while still allowing moves between notes inside the current space.

**Exit archive** returns to the previous ordinary tab if available. **Restore space** in the space menu opens the restored tab immediately. Removing the last archived space ends archive mode. The store keeps the complete collection for ordering, updates both cached representations on success and protects the change from older reads.

### Display order

[`useSpacesOrderStore`](https://github.com/hahavenn/better/blob/main/app/stores/spaces/order.ts) persists two ID arrays in local storage: `pinned` and `regular`. The server owns the `baseSettings.pinned` classification, while this client store owns the order within each group.

`useSpacesOrder()` reconciles stored IDs with the current list: it removes deleted spaces, appends new ones, and moves IDs between groups when the server-side pinned state changes. Archiving preserves known positions and server-side pinning. Restoration appends a space to its group when the local order has no saved position. Keyboard reordering skips hidden IDs. An empty list before the first fetch does not erase stored order.

## Reordering and pinning

`useSpacesTabsDragAndDrop()` supports pointer drag-and-drop and keyboard reordering. Moving within a group changes only local order. Moving across the pinned/regular boundary also patches `baseSettings.pinned`; if that request fails, the local move is not allowed to become authoritative.

`SpacesTabList.vue` provides tab keyboard navigation and accessible selected state. Desktop tabs and the desktop dropdown display the registered space type icon. The mobile list and its selected value show the same type icons. Pinned spaces have an additional pin marker outside archive mode. Desktop tab buttons use the thematic palette by default, including their pin/unpin icons. Inactive tabs have a transparent background at rest; the selected tab uses the thematic active fill, and hover, press and keyboard focus use the same palette. The mobile select also uses the thematic palette by default, including its outline, icon and options. The separator between the switcher and the collection creation button uses the same default thematic palette through `UiDivider`. `ActiveSpace.vue` and the tab list both expose pin controls backed by the same server setting and then refresh affected state.

When desktop tabs overflow, their horizontal scrollbar is hidden while scrolling remains available. Transparent arrow buttons appear over the edges that have more content to scroll to; a translucent blurred gradient beneath each button fades tabs as they pass underneath. Each click smoothly scrolls by the total scrollable content width divided by the number of spaces, clamped to the scroll limits; scrolling is instant when animations are disabled in user settings or the system requests reduced motion. The buttons update after scrolling, viewport resizing and changes to tab content, and disappear at their respective edges. If a focused arrow disappears at an edge, focus moves to the other available arrow. An ordinary vertical mouse wheel over the list scrolls the tabs horizontally. Native horizontal gestures, Shift-wheel and Ctrl-wheel zoom retain their browser behavior. At either end of the list, or when all tabs fit, vertical wheel events remain available for page scrolling.

A square, filled button to the left of the desktop tabs opens a dropdown of spaces in the current mode in the same order, with pin icons and a checkmark for the current space. It remains visible when all tabs fit and stays outside the horizontally scrolling area. Its expand/collapse icon reflects whether the list is open. Opening focuses the current space; Arrow Up/Down and Home/End move focus, while Enter/Space activates a choice. Choosing a space closes the dropdown and focuses its tab. Escape or an outside click also closes it.

The mobile switcher uses a select beside the available collection actions. Its option list is at most half the current viewport height and scrolls internally.

## Loading and errors

Space stores use `useSafeFetch`, which returns explicit results and produces consistent localized error toasts. Components wrap region changes with `useContainerLoading`; initial loads and user-blocking changes may block the container, while background full-space refreshes use a non-blocking outline.

Local actions such as create, duplicate, or delete keep their triggering controls or dialogs in a loading state and guard against repeated calls. See [Frontend requests and loading](../../developerGuidelines/frontend/requests.md).

Deletion protection appears in the creation form and the active-space settings menu. Enabling it is saved immediately. Disabling it restores the authoritative checked state and opens a current-password dialog; cancellation or failure leaves protection enabled. Choosing **Delete space** closes the menu before opening confirmation and restores focus to the stable menu trigger on cancellation. Ordinary space deletion keeps the existing danger confirmation, while a protected space uses one danger dialog that combines the irreversible-action warning with the current-password field. Credential failures are shown inline and retain the dialog for retry. Successful mutations refresh both list and full representations so every consumer sees the authoritative base setting.

## Related documentation

- [Space lifecycle](./lifecycle.md) describes the matching server operations.
- [Space settings](./settings.md) describes base and type-specific settings.
- [Notes frontend](./notes/frontend.md) describes Notes.
- [Passwords frontend](./passwords/frontend.md) covers secure creation, local snapshots and cancellation.
- [Frontend state](../../developerGuidelines/frontend/state.md) explains the general store and composable rules.
