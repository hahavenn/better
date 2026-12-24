<script setup lang="ts">
import completedNoteDesktopImage from "../../../../../tests/playwright/screenshots/desktop-light/spaces/notes/crud.test.ts/space-with-completed-note.png";
import settingsDropdownImage from "../../../../../tests/playwright/screenshots/desktop-light/spaces/notes/settings.test.ts/settings-dropdown.png";
import completedNoteMobileImage from "../../../../../tests/playwright/screenshots/mobile-light/spaces/notes/crud.test.ts/space-with-completed-note.png";
</script>

# Notes space

The Notes space helps you organize related checklists, reference lists, and short pieces of text in one place. A space contains note cards, and every card contains any number of text items. A note can behave either as a checklist or as a plain list.

[[toc]]

## Quick reference

| What you want to do                                        | Where to do it                                                                                                             |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Create a note                                              | Select **Add note** in the space header.                                                                                   |
| Add an item                                                | Select the plus button at the bottom of a note or **Add item** in its actions menu.                                        |
| Edit an item                                               | Select the item's text or use **Edit** in its actions menu.                                                                |
| Delete an item                                             | Select the item's trash button.                                                                                            |
| Use a note as a checklist                                  | Open the note's actions menu and enable **Checklist**.                                                                     |
| Show overall completion                                    | Open **Space actions** and enable **Progress bar**.                                                                        |
| Reorder notes                                              | On desktop, enable **Drag mode**, then drag a note handle or use <kbd>Alt</kbd> + arrow keys.                              |
| Change checklist mode, duplicate, or move several notes    | Open **Space actions**, choose **Select**, select the notes, then choose the required action from the selection indicator. |
| Duplicate, copy, move, or delete several items in one note | Open the note's actions menu, choose **Select items** or **Select all items**, then use the selection indicator.           |
| Copy or move a note                                        | Open the note's actions menu and select **Copy to…** or **Move to…**.                                                      |
| Copy or move one item                                      | Open the item's actions menu, select **Copy to…** or **Move to…**, then choose a space and note.                           |
| Open this guide                                            | Open **Space actions** and select **Documentation**.                                                                       |
| Reduce pop-up notifications                                | Open application **Settings**, choose **Notifications**, and disable the optional notification types you do not want.      |

## Start a Notes space

Select **Create** beside the tabs to open the dialog. On mobile it fills the screen. Enter an optional space name and description, choose **Notes** as the type, adjust the initial settings if needed, and confirm the creation. The space name and description remain editable later from the space actions menu.

Use a separate space when a group of notes has its own purpose or lifecycle. For example, you might keep a project checklist, a reading queue, and recurring household tasks in different spaces rather than mixing them into one long list.

## Add notes and items

Select **Add note** in the space header, enter a name, and press <kbd>Enter</kbd> or use the confirmation button. Notes created from the header appear at the beginning of the space. On mobile, another **Add note** button appears below the last note; it opens the form there and keeps the created note at the end, including after a reload. You can leave the name blank to create an untitled note. Only one creation form opens at a time, and a failed request keeps your draft for retry.

Each note card has an **Add note item** control. Enter an item and press <kbd>Enter</kbd>; the input stays open so you can add several items in succession. Press <kbd>Escape</kbd> to close it. Use the note's actions menu to edit its name, add another item, duplicate the complete note, copy or move it to another Notes space, delete it, or switch its **Checklist** behavior.

**Copy to…** leaves the original note in place and creates an independent copy. **Move to…** keeps the same note and items but removes the card from the source after the server completes the move. Choose an existing Notes space and press **Confirm**, or select **Create space** to name and configure a new one.

Items use the same dialog. Choose a space and a note, then press **Confirm**. The current space is marked and the source note is not offered there. Unnamed notes are numbered. **Create space** opens the normal creation form and places a copy in one untitled note, or safely moves the item after space creation. A moved completed item becomes incomplete when its destination note is not a checklist.

Creating a target for a move happens in two safe steps. The application creates an empty space first and then moves the note. If the second step fails, the notification explains that the new space is empty and the original note remains in its source space; return there and retry the move to the space that was just created.

Select an item's text to edit it. Its actions menu also supports editing, duplication, copying, and moving. Delete the item with the adjacent trash button: it is always visible on touch devices and appears with the actions button when you hover over or move keyboard focus into the item on devices with hover.

## Select and change several notes

Choose **Select** in a note’s menu to start with that note checked. Open **Space actions** and choose **Select** to show a checkbox on every note. Select individual cards, or use **Select all** in the space menu. Open the selection indicator and choose **Copy to…** to place independent copies in an existing Notes space or create a new one. The copies form a block at the beginning of the destination in the same order as the source, while the source remains unchanged. A successful copy ends selection; a failure keeps the selection and destination view available for retry.

Choose **Duplicate selected** to create each complete copy, including all of its items and completion states, immediately before its original. The originals remain unchanged, and selection mode ends after the refreshed list is visible.

Choose **Move to…** to move the same notes into an existing Notes space or a newly created one. They keep their identities and form a block at the beginning of the destination in their source order. A failed move leaves every selected note in the source and keeps the selection available for retry.

Choose **Enable checklist** or **Disable checklist** to set one explicit mode for every selected note. The unavailable command is disabled when all selected notes already have its target mode; both commands are available for a mixed selection. Both commands apply immediately without confirmation. Disabling resets every completed item in the affected notes, and those marks cannot be restored. A successful change refreshes the space and ends selection, while a failure keeps the selection available for retry.

For an existing destination, check the space and press **Confirm**. Cancelling the creation dialog returns to the picker. If a request fails, the current selection stays active so you can retry. Even when every note is selected, the interface sends the explicit selection rather than invoking the separately protected API operation for all notes.

## Select and change several items

Choose **Select** in an item’s menu to begin with that item checked. Open a note's actions menu and choose **Select items** to enter selection mode without choosing anything yet, or choose **Select all items** to select the full note immediately. Selection is limited to one note at a time: starting it in another note replaces the current item selection, and starting note selection ends item selection. The active note has a moving gradient outline, expands to show its rows, and replaces completion controls or bullets with selection checkboxes. Its expand control remains available, while adding and editing items are paused until selection ends.

Choose individual rows or use **Select all items** to fill a partial selection. Once every item is selected, the same menu command becomes **Clear selection**. You can also close the selection from the indicator. Note selection, item selection and drag mode are mutually exclusive: starting one ends the previous mode. While an action is saving, wait for it to finish before switching modes.

The selection indicator supports **Duplicate selected**, **Copy to…**, **Move to…**, and **Delete selected**. Copy and move first ask for a Notes space and then a destination note; the source note is excluded when choosing inside the current space. Choosing **Create space** opens the creation dialog and places copied items, or safely moves the selected items after the space is created. Items keep their source order, and completion is reset when the destination note is not a checklist.

Every selected-item action is applied as one operation. If any selected ID is no longer valid or another error occurs, none of the items are changed and the current selection remains available for retry. Deletion uses the space's **Delete without confirmation** setting; other selected-item actions do not require confirmation.

<img :src="completedNoteDesktopImage" alt="A Notes space with one checklist containing two items and a visible progress bar">

## Use checklists and progress

Enable **Checklist** in a note's actions menu when its items represent work that can be completed. Checklist items receive checkboxes and the note header shows the completed and total counts. Plain-list items use bullets instead and do not contribute to progress.

The space-level **Progress bar** setting displays combined completion across all checklist notes. Plain-list notes are excluded. Reaching full completion launches a brief confetti celebration around the progress bar; completing an already finished space on initial load does not replay it. The celebration is omitted when **Disable animations on the site** or operating-system reduced motion is enabled. Turning a checklist note into a plain list resets its completed items, so confirm that the completion history is no longer needed before switching the behavior off.

### Example

A release-preparation space could contain these cards:

- **Before release** as a checklist with items such as “Run tests”, “Review documentation”, and “Create backup”.
- **Release links** as a plain list containing the deployment dashboard, changelog, and monitoring pages.
- **After release** as another checklist for smoke testing and team notifications.

The progress bar counts only items in **Before release** and **After release**.

## Arrange and expand notes

Notes flow from left to right into additional columns as the available screen width grows. Cards stack independently inside each column, so a shorter note is followed immediately by the next note in that column instead of leaving empty space beside a taller card. Use the expand/collapse control at the upper right of a card, next to its actions menu, to show or hide its items. The bottom of the card contains a single full-width plus button for adding an item.

On desktop, enable **Drag mode** in the space actions menu to reveal a handle on every note. Drag a handle to a new position, or focus it and use <kbd>Alt</kbd> with an arrow key. Left and right move one position; up and down move by one logical row, even when cards in the masonry columns have different heights. The saved order remains after a reload. The **Drag mode** panel stays visible while reordering is enabled. Use its close button or press <kbd>Escape</kbd> to finish the mode; completed moves remain saved. During an active drag, the first <kbd>Escape</kbd> cancels only that move. Drag mode itself is temporary and turns off after a reload or when you leave the space.

## Space actions and settings

Open the three-dot **Space actions** menu in the space header to manage the space and Notes behavior.

<img :src="settingsDropdownImage" alt="The complete Notes space actions menu">

Reading the menu from top to bottom:

1. **Actions** — edit the name or description, duplicate the space, open this documentation or the tutorial, archive or restore the space, or choose **Delete space**.
2. **Settings** — pin the space in the list or use fullscreen mode.
3. **Note actions** — select notes, collapse or expand all notes, or delete them all.
4. **Note settings** — show progress, choose the initial expanded state, skip deletion confirmation, or temporarily enable note reordering.
5. Review the creation and modification dates and, for archived spaces, the archive date.

The common actions let you:

- edit or add the space name and description;
- duplicate the space with its notes, items, and Notes settings;
- open this documentation for the current space type;
- pin the space in the space list;
- enter or leave fullscreen mode;
- delete the space after confirmation.

While fullscreen is active, the bordered exit button beside **Add note** lets you return to the normal layout. Desktop shows the label; narrower screens show an icon with a tooltip. Leaving fullscreen keeps your current selection or drag mode. Its contextual panel stays above the space controls.

The Notes settings are:

| Setting                         | Effect                                                                        | Saved after reload |
| ------------------------------- | ----------------------------------------------------------------------------- | ------------------ |
| **Progress bar**                | Shows combined completion for checklist notes.                                | Yes                |
| **Collapse notes on open**      | Starts note items collapsed when the space opens on any device.               | Yes                |
| **Delete without confirmation** | Deletes notes and items immediately instead of showing a confirmation dialog. | Yes                |
| **Drag mode**                   | Shows note reordering handles on desktop.                                     | No                 |

The menu also shows when the space was created and last changed.

::: danger Delete without confirmation
When this setting is enabled, selecting a delete action removes the note or item immediately. Deleted content cannot be restored from the interface.
:::

## Archive a space

Choose **Space actions** → **Archive space** to put a project away. Use the archive button beside **Create** to open your most recently archived space. The number shows how many spaces are in the archive. If all spaces are archived, use **Open archive** on the empty screen.

You can still edit notes and attachments. **Exit archive** takes you back to your previous space. Choose **Space actions** → **Restore space** to return the selected space to your ordinary tabs. Better keeps its pin and restores its position when available on this device.

## How changes are saved

There is no page-level **Save** button. Creating, completing, duplicating, deleting, reordering, and changing a setting sends that individual change to the server immediately. Text inputs are saved when you confirm them with <kbd>Enter</kbd>, their confirmation control, or the confirmation dialog shown for names and descriptions.

A spinner marks the control that is currently saving. Some changes also show a moving outline around the space while its data is refreshed. Wait until those indicators disappear before closing or reloading the page.

If an operation fails, the application shows a notification. Editable text is normally kept open so you can retry, while toggles return to their previously saved state. To reduce nonessential pop-ups, open application **Settings**, select **Notifications**, and disable success or informational notifications. Warning and error notifications remain enabled so important failures are not hidden.

## Deleting content safely

Notes does not currently provide a trash folder or restore action. The scope of deletion depends on the control you use:

| Deleted object | What is removed                                    | Confirmation      |
| -------------- | -------------------------------------------------- | ----------------- |
| Note item      | Only that item.                                    | Shown by default. |
| Note           | The note and all of its items.                     | Shown by default. |
| Space          | The space, all notes, all items, and its settings. | Always shown.     |

**Delete space** is available in the space actions menu on every device. Tablet and desktop also show a trash button in the header; mobile uses the menu entry. Both open confirmation, and a protected space also requires your current password.

The **Delete without confirmation** setting applies only to notes and their items; it does not bypass confirmation when deleting the entire space. Enable it only when speed is more important than protection from accidental clicks.

## Desktop, tablet, and mobile

The core actions—creating, editing, completing, duplicating, and deleting notes and items—are available at every supported screen size. On touch devices, an item's trash and actions buttons stay visible; on devices with hover, they appear when the item is hovered or receives keyboard focus. On narrow screens, space and note controls become compact icon buttons, and note cards use fewer columns.

**Collapse notes on open** is available on mobile, tablet, and desktop, and controls the initial state at every screen size. **Drag mode** remains desktop-only, so note reordering is not available on tablet or mobile.

<img :src="completedNoteMobileImage" alt="A Notes space on a mobile screen">

## Keyboard use

All actions are reachable by keyboard. Useful shortcuts include:

- <kbd>Enter</kbd> to submit a focused note or item input;
- <kbd>Escape</kbd> to close the current input, menu or dialog first, then the active selection or drag mode, then fullscreen on a later press; holding the key does not dismiss successive layers;
- <kbd>Alt</kbd> + arrow keys to move a note while its desktop drag handle is focused;
- <kbd>F</kbd> to toggle fullscreen while focus is outside an editable field;
- <kbd>Delete</kbd> to request deletion of the active space while focus is outside an editable field.

Destructive actions show a confirmation dialog unless **Delete without confirmation** is enabled. Loading indicators and the space outline show when an operation is still being saved; wait for them to finish before closing the page.

## Troubleshooting

| What you see                                    | What to check                                                                                                    |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| The progress bar is missing.                    | Open **Space actions** and enable **Progress bar**.                                                              |
| Completing items does not change progress.      | Open the note's actions menu and make sure **Checklist** is enabled. Plain-list items are excluded.              |
| Note drag handles are missing.                  | Reordering is desktop-only. On desktop, enable **Drag mode** in **Space actions**.                               |
| Drag mode disappeared after a reload.           | This is expected: Drag mode is temporary and is not saved.                                                       |
| Notes open in an unexpected state.              | Check **Collapse notes on open** in **Space actions**; the saved setting applies on mobile, tablet, and desktop. |
| A deleted note or item was not confirmed.       | **Delete without confirmation** is enabled. Disable it in **Space actions** to restore confirmation dialogs.     |
| Too many success or information pop-ups appear. | Open application **Settings → Notifications** and disable the optional notification types you do not need.       |

## Add attachment

Open the add-item form and choose **Add attachment → Add files**, drop files on a note card, or paste files into the form. Each file uploads immediately and becomes its own item; the text field remains a separate draft. Use a file item's edit action to add or clear its caption.

Select an image or video to open an enlarged viewer, use the inline audio player's Play/Pause and seek bar, open PDF documents in a new tab, or download other files. Press the audio multiplier to cycle through 1×, 1.25×, 1.5× and 2×, then back to 1×. Audio loads after Play, so its duration first appears when metadata is ready. A playback error offers retry. Every file item offers **Download** in its menu. Large or unsupported media uses a file card instead of an automatic preview.

The bottom-right **Uploads** panel remains available while switching spaces. Pause to retain accepted data, resume to continue, or cancel to discard an unfinished upload. After reloading, use **Select file to continue** and choose the same original. Interrupted uploads are kept for seven days after their last activity. A gray note outline means its uploads are waiting for a connection. See [Files in Notes](./files.md) for the complete behavior.

## Record photos, video and audio

Open a note's add-item form and choose **Add attachment**. You can select existing photos/videos/files, take a photo, record camera video or record audio. Supported browsers also offer screen recording: choose whether to include your microphone, then select the source in the browser's picker. The browser may ask for camera or microphone access. Use HTTPS or localhost; plain HTTP on a local network may not support capture.

Audio has Send, Pause/Continue and Delete controls. Send adds the available recording immediately. Unfinished audio stays in a list in its original note, including after leaving the note. On return or reload, a locally saved draft can be continued, sent or deleted. Starting another recording pauses the previous one. A warning beside a draft means it is not being saved locally; keep the page open until you send it if you need that audio.

Audio drafts belong to this browser and account. Clearing browser data can remove them. Sudden closure can lose the most recent unfinished block. There is no app-imposed duration or draft-count limit, but device storage is finite. Video and screen recordings are not restored after closing the page.

Photos and completed video/screen recordings open a preview before Add. You can retake/re-record or confirm deletion when closing an unsent preview. Copy in a photo preview copies the image while keeping it open. An existing text item's menu can copy its text; an image item's menu can separately copy the image or a nonempty caption. Image copying uses PNG, and the receiving app must support pasting that format.
