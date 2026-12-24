# Passwords frontend

## Component ownership

The common space shell selects independent registries from `app/components/spaces/`. The Passwords creation panel prepares initial values even though persisted settings are null. It compares master inputs, owns cancellation and clears local secrets on departure. Its preparation object provides failure, resolution and finish hooks to the common form. The common form never needs to inspect a key.

| Owner                                 | Responsibility                                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `controls/passwords`                  | Add and lock controls. The lock appears only with a master password.                                                        |
| `information/passwords`               | Read-only algorithm and used capacity in the space menu.                                                                    |
| `more/passwords`                      | Selection, import, export, protection changes and deletion of all rows.                                                     |
| `content/passwords/PasswordSpace.vue` | One active opening, its commands, table, editor, mobile details and dialogs.                                                |
| `content/passwords/FileDialog.vue`    | File selection, column mapping, independent password, review, progress and cancellation.                                    |
| `tutorial/passwords`                  | Steps for adding, editing, saving, reading and, where applicable, locking. The save step advances after the creation event. |

The Pinia UI store coordinates menu state, commands and session cleanup. Its private lifetime object passes a new key once to the matching context. Keep keys and row contents outside serialized stores, SSR payloads, persisted preferences, URLs and log targets.

## Display and loading

The locked view draws fixed placeholder strings using the entry count. Blur covers the table. Search and sorting remain visible and disabled. The unlock form accepts Enter, keeps credential errors local and supports cancellation by navigation. An initial load failure uses a standard notification. Container progress remains nonblocking so the owner can lock while work is pending.

The table uses page scrolling and grows with multi-line fields. Each text field has a distinct copy control. Desktop shows row actions alongside the fields. Mobile offers login and details, with the action menu opening above its footer button. Draft actions live in the dialog footer. Editing starts through the menu, and a successful save reloads the list.

## Selection and transfer

Desktop rows expose checkboxes. On mobile, **Select** in entry actions checks that row and closes details. For one entry or a selection, the [destination dialog](../../../developerGuidelines/howToAddSpaceType.md#copy-and-move-destinations) accepts another Passwords space or creates one with its type fixed. Duplicate stays local.

Creation keeps the unlocked source mounted. The transfer uses the new destination’s one-time key handoff when required and restores it for first opening only after success. A failed transfer keeps the source active and identifies the created destination for inspection before retrying. Cancellation returns to the picker and clears any typed destination password. Locking or leaving the source invalidates the operation.

## Local work and release

`usePasswordTable` owns the complete list and a derived view. The server orders the list by creation time and ID. Oldest first reverses that order. Login sorting uses locale-aware comparison with an ID tie-breaker. The search worker lowercases and removes everything except Unicode letters and numbers from the query and each individual login and description. It returns matching IDs. Symbols alone match the whole table. A new search cancels the previous one.

The Argon2, CSV and search workers have separate lifetimes. Cancellation stops their work and terminates the owned worker. Lock clears both snapshots, cancels delayed searches and invalidates the previous access signal. A delayed response cannot repopulate a released view. During file dialogs the search field is read-only and isolated from credential inputs to prevent browser autofill from changing the filter. See the [lifecycle](./lifecycle.md) for request and transaction boundaries.
