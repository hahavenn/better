# UiEditableField

`UiEditableField` edits the native text element supplied by its default slot. Pass one native heading, paragraph or span; the component adds no wrapper and preserves that element's attributes and scoped styles. Without a native slot element it uses a span containing `value`. `UiTextArea` remains a separate component for ordinary forms.

## Interaction

One click on displayed text starts editing in the same element using `contenteditable="plaintext-only"`. A pointer click restores the caret near that text position when the browser supports point-based caret lookup; programmatic entry places it at the end. Editing preserves native selection, undo and text insertion. Shift+Enter inserts a line break; Enter saves the trimmed value, Escape discards the draft, and losing focus saves immediately without confirmation. An unchanged trimmed value closes silently. IME composition does not trigger Enter or Escape actions.

View-mode links keep their normal navigation. Clicking surrounding text edits the full original value, including URLs; a caller's Edit menu can start editing a link-only value. While editing, all content is plain text. The slot owns view-mode link rendering after saving or cancellation. HTML-looking text is always rendered literally; formatting, file drops and clipboard content without plain text are rejected.

The editor adds no border or background and retains the caller's text styling. Give empty view-mode titles a minimum line height and a localized accessible label at their owning call sites so the blank area remains clickable. The active editor has textbox semantics and uses `entityLabel` as its accessible name.

## Props and events

- `value: string | null` — authoritative text used when an edit starts and when checking changes.
- `entityLabel: string` — localized editor label and entity name in deletion confirmation.
- `isLoading?: boolean` — prevents starting, mutating or saving an edit while its owning action is pending.
- `offerDeleteOnEmpty?: boolean` — defaults to `false`; Backspace on an already empty field requests deletion.
- `confirmDelete?: boolean` — defaults to `true`; confirms deletion with the field's own dialog. Disable it when the parent owns confirmation.
- `save(value: string)` — changed, trimmed plain text. The field exits editing before emitting; the parent persists and refreshes authoritative data.
- `delete` — deletion request, after local confirmation when enabled.
- `editStart` — emitted after the native element enters editing and receives focus; parents may recalculate surrounding layout.

There is no save-confirmation prop or dialog model. Loading and failed-save recovery belong to the caller: prevent repeated submissions, release loading in every branch, and call `startEditing(draft)` after a recoverable failure when the same entity is still active. Cancelled requests and session-ending failures must not restore stale private drafts.

## Exposed method

`startEditing(initialValue?: string)` enters editing using `value`, or a supplied failed-save draft. It is ignored while editing or loading and cannot restore focus after unmount.

## Empty-field deletion

Backspace on an already empty field offers deletion only when `offerDeleteOnEmpty` is enabled. Held-key repeats do not create repeated requests. With `confirmDelete: false`, the parent receives `delete` immediately and the empty editor remains available after a declined confirmation. Blur while a deletion request is pending does not save the empty value. A later deliberate Backspace can request deletion again; typing resumes normal saving.
