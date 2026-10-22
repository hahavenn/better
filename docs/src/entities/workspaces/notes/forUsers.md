<script setup lang="ts">
import completedNoteDesktopImage from "../../../../../tests/playwright/screenshots/desktop-light/workspaces/notes/crud.test.ts/workspace-with-completed-note.png";
import settingsDropdownImage from "../../../../../tests/playwright/screenshots/desktop-light/workspaces/notes/settings.test.ts/settings-dropdown.png";
import completedNoteMobileImage from "../../../../../tests/playwright/screenshots/mobile-light/workspaces/notes/crud.test.ts/workspace-with-completed-note.png";
</script>

# Notes workspace

The Notes workspace helps you organize related checklists, reference lists, and short pieces of text in one place. A workspace contains note cards, and every card contains any number of text items. A note can behave either as a checklist or as a plain list.

[[toc]]

## Quick reference

| What you want to do | Where to do it |
| --- | --- |
| Create a note | Select **Add note** in the workspace header. |
| Add an item | Select the plus button at the bottom of a note or **Add value** in its actions menu. |
| Edit an item | Select the item's text or use **Edit** in its actions menu. |
| Use a note as a checklist | Open the note's actions menu and enable **Checklist**. |
| Show overall completion | Open **Workspace actions** and enable **Progress bar**. |
| Reorder notes | On desktop, enable **Drag mode**, then drag a note handle or use <kbd>Alt</kbd> + arrow keys. |
| Change checklist mode, duplicate, or move several notes | Open **Workspace actions**, choose **Select**, select the notes, then choose the required action from the selection indicator. |
| Copy or move a note | Open the note's actions menu and select **Copy to…** or **Move to…**. |
| Copy or move one value | Open the value's actions menu, select **Copy to…** or **Move to…**, then choose a workspace and note. |
| Open this guide | Open **Workspace actions** and select **Documentation**. |
| Reduce pop-up notifications | Open application **Settings**, choose **Notifications**, and disable the optional notification types you do not want. |

## Start a Notes workspace

Select **Create**, enter an optional workspace name and description, choose **Notes** as the type, adjust the initial settings if needed, and confirm the creation. The workspace name and description remain editable later from the workspace actions menu.

Use a separate workspace when a group of notes has its own purpose or lifecycle. For example, you might keep a project checklist, a reading queue, and recurring household tasks in different workspaces rather than mixing them into one long list.

## Add notes and items

Select **Add note** in the workspace header, enter a name, and press <kbd>Enter</kbd> or use the confirmation button. New notes appear at the beginning of the workspace.

Each note card has an **Add note value** control. Enter an item and press <kbd>Enter</kbd>; the input stays open so you can add several items in succession. Press <kbd>Escape</kbd> to close it. Use the note's actions menu to edit its name, add another item, duplicate the complete note, copy or move it to another Notes workspace, delete it, or switch its **Checklist** behavior.

**Copy to…** leaves the original note in place and creates an independent copy. **Move to…** keeps the same note and items but removes the card from the source after the server completes the move. In either view, choose an existing Notes workspace or select **Create workspace** to name and configure a new one.

Values use the same actions with a two-step destination picker. Choose a workspace first and then a note; the current workspace is marked and the source note is not offered there. Notes without a name appear as **Untitled**. **Create workspace** opens the normal creation form and places a copy in one untitled note, or safely moves the value after workspace creation. A moved completed value becomes incomplete when its destination note is not a checklist.

Creating a target for a move happens in two safe steps. The application creates an empty workspace first and then moves the note. If the second step fails, the notification explains that the new workspace is empty and the original note remains in its source workspace; return there and retry the move to the workspace that was just created.

Select an item's text to edit it. Its actions menu also supports editing, duplication, and deletion.

## Select and change several notes

Open **Workspace actions** and choose **Select** to show a checkbox on every note. Select individual cards, or use **Select all** in the workspace menu. Open the selection indicator and choose **Copy selected to…** to place independent copies in an existing Notes workspace or create a new one. The copies form a block at the beginning of the destination in the same order as the source, while the source remains unchanged. A successful copy ends selection; a failure keeps the selection and destination view available for retry.

Choose **Duplicate selected** to create each complete copy, including all of its items and completion states, immediately before its original. The originals remain unchanged, and selection mode ends after the refreshed list is visible.

Choose **Move selected to…** to move the same notes into an existing Notes workspace or a newly created one. They keep their identities and form a block at the beginning of the destination in their source order. A failed move leaves every selected note in the source and keeps the selection available for retry.

Choose **Enable checklist** or **Disable checklist** to set one explicit mode for every selected note. The unavailable command is disabled when all selected notes already have its target mode; both commands are available for a mixed selection. Disabling requires confirmation because every completed item in the affected notes is reset and cannot be restored. A successful change refreshes the workspace and ends selection, while a failure keeps the selection available for retry.

Copying and duplicating selected notes do not require confirmation because the originals remain available. If a request fails, the current selection stays active so you can retry. Even when every note is selected, the interface sends the explicit selection rather than invoking the separately protected API operation for all notes.

<img :src="completedNoteDesktopImage" alt="A Notes workspace with one checklist containing two items and a visible progress bar">

## Use checklists and progress

Enable **Checklist** in a note's actions menu when its items represent work that can be completed. Checklist items receive checkboxes and the note header shows the completed and total counts. Plain-list items use bullets instead and do not contribute to progress.

The workspace-level **Progress bar** setting displays combined completion across all checklist notes. Plain-list notes are excluded. Turning a checklist note into a plain list resets its completed items, so confirm that the completion history is no longer needed before switching the behavior off.

### Example

A release-preparation workspace could contain these cards:

- **Before release** as a checklist with items such as “Run tests”, “Review documentation”, and “Create backup”.
- **Release links** as a plain list containing the deployment dashboard, changelog, and monitoring pages.
- **After release** as another checklist for smoke testing and team notifications.

The progress bar counts only items in **Before release** and **After release**.

## Arrange and expand notes

Notes flow into additional columns as the available screen width grows. Use the expand/collapse control at the bottom of a card to show or hide its items.

On desktop, enable **Drag mode** in the workspace actions menu to reveal a handle on every note. Drag a handle to a new position, or focus it and use <kbd>Alt</kbd> with an arrow key. Left and right move one position; up and down move by a grid row. The saved order remains after a reload. Drag mode itself is temporary and turns off after a reload or when you leave the workspace.

## Workspace actions and settings

Open the three-dot **Workspace actions** menu in the workspace header to manage the workspace and Notes behavior.

<img :src="settingsDropdownImage" alt="The complete Notes workspace actions menu">

Reading the menu from top to bottom:

1. **Workspace content** — edit the name or description, duplicate the workspace, or open this documentation.
2. **Workspace display** — pin the workspace in the list or use fullscreen mode.
3. **Notes behavior** — show progress, choose the initial expanded state, skip deletion confirmation, or temporarily enable note reordering.
4. **Workspace information** — review the last-modified and creation dates. These rows are informational rather than actions.

The common actions let you:

- edit or add the workspace name and description;
- duplicate the workspace with its notes, items, and Notes settings;
- open this documentation for the current workspace type;
- pin the workspace in the workspace list;
- enter or leave fullscreen mode.

The Notes settings are:

| Setting | Effect | Saved after reload |
| --- | --- | --- |
| **Progress bar** | Shows combined completion for checklist notes. | Yes |
| **Collapse notes on open** | Starts note items collapsed when the workspace opens on desktop. | Yes |
| **Delete without confirmation** | Deletes notes and items immediately instead of showing a confirmation dialog. | Yes |
| **Drag mode** | Shows note reordering handles on desktop. | No |

The menu also shows when the workspace was created and last changed.

::: danger Delete without confirmation
When this setting is enabled, selecting a delete action removes the note or item immediately. Deleted content cannot be restored from the interface.
:::

## How changes are saved

There is no page-level **Save** button. Creating, completing, duplicating, deleting, reordering, and changing a setting sends that individual change to the server immediately. Text inputs are saved when you confirm them with <kbd>Enter</kbd>, their confirmation control, or the confirmation dialog shown for names and descriptions.

A spinner marks the control that is currently saving. Some changes also show a moving outline around the workspace while its data is refreshed. Wait until those indicators disappear before closing or reloading the page.

If an operation fails, the application shows a notification. Editable text is normally kept open so you can retry, while toggles return to their previously saved state. To reduce nonessential pop-ups, open application **Settings**, select **Notifications**, and disable success or informational notifications. Warning and error notifications remain enabled so important failures are not hidden.

## Deleting content safely

Notes does not currently provide a trash folder or restore action. The scope of deletion depends on the control you use:

| Deleted object | What is removed | Confirmation |
| --- | --- | --- |
| Note item | Only that item. | Shown by default. |
| Note | The note and all of its items. | Shown by default. |
| Workspace | The workspace, all notes, all items, and its settings. | Always shown. |

The **Delete without confirmation** setting applies only to notes and their items; it does not bypass confirmation when deleting the entire workspace. Enable it only when speed is more important than protection from accidental clicks.

## Desktop, tablet, and mobile

The core actions—creating, editing, completing, duplicating, and deleting notes and items—are available at every supported screen size. On narrow screens, workspace and note controls become compact icon buttons, and note cards use fewer columns.

Notes always start collapsed on mobile. **Collapse notes on open** and **Drag mode** are desktop-only controls, so note reordering is not available on tablet or mobile.

<img :src="completedNoteMobileImage" alt="A Notes workspace on a mobile screen">

## Keyboard use

All actions are reachable by keyboard. Useful shortcuts include:

- <kbd>Enter</kbd> to submit a focused note or item input;
- <kbd>Escape</kbd> to close an input, menu, or dialog;
- <kbd>Alt</kbd> + arrow keys to move a note while its desktop drag handle is focused;
- <kbd>F</kbd> to toggle fullscreen while focus is outside an editable field;
- <kbd>Delete</kbd> to request deletion of the active workspace while focus is outside an editable field.

Destructive actions show a confirmation dialog unless **Delete without confirmation** is enabled. Loading indicators and the workspace outline show when an operation is still being saved; wait for them to finish before closing the page.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| The progress bar is missing. | Open **Workspace actions** and enable **Progress bar**. |
| Completing items does not change progress. | Open the note's actions menu and make sure **Checklist** is enabled. Plain-list items are excluded. |
| Note drag handles are missing. | Reordering is desktop-only. On desktop, enable **Drag mode** in **Workspace actions**. |
| Drag mode disappeared after a reload. | This is expected: Drag mode is temporary and is not saved. |
| Notes open collapsed on mobile. | This is expected on mobile regardless of the desktop **Collapse notes on open** setting. |
| A deleted note or item was not confirmed. | **Delete without confirmation** is enabled. Disable it in **Workspace actions** to restore confirmation dialogs. |
| Too many success or information pop-ups appear. | Open application **Settings → Notifications** and disable the optional notification types you do not need. |

