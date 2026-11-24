# ConfirmDialog ui component

Confirmation dialog: title, description and confirm / cancel buttons. A thin
wrapper over [UiDialog](../Dialog/UiDialog.vue) — all modal behavior (focus
trap, `Esc`, overlay click, scroll lock, focus restore) is inherited from it

- [Usage](#usage)
- [Props](#props)
- [Model](#model)
- [Events](#events)
- [Loading state](#loading-state)

## Usage

```html
<UiConfirmDialog
  v-model="isDeleteDialogOpen"
  :title="deleteConfirmTitle"
  :description="deleteConfirmDescription"
  :confirm-label="$t('action.delete')"
  :cancel-label="$t('action.cancel')"
  confirm-action-log="space.delete.confirm"
  type="danger"
  @confirm="onDelete"
/>
```

## Behavior

- `role` defaults to `alertdialog` (the dialog interrupts the user and requires
  a response)
- Focus moves to the cancel button when the dialog opens (it is the first
  focusable element in the dialog)
- Both action buttons explicitly disable thematic coloring. Cancel uses neutral with a transparent resting background and standard neutral interaction fills. Confirm uses red for `type="danger"` and green for ordinary `type="confirm"`, independently of the application theme color.
- `confirmActionLog` forwards a feature-owned semantic target to the confirm
  button as `data-action-log`; the dialog does not define feature semantics
- Left/Right arrow keys move focus between the cancel and confirm buttons
- `Esc` / overlay click / cancel button close the dialog and emit `cancel`

## Loading state

Pass `isLoading` while the confirmed action is running (the dialog stays open —
close it via the model after the action finishes):

```html
<UiConfirmDialog
  v-model="isDeleteDialogOpen"
  :is-loading="isDeleting"
  type="danger"
  @confirm="onDelete"
/>
```

- the confirm button switches to `isLoading` (the label stays, the loader is
  shown before it, the button becomes natively `disabled` with the `wait`
  cursor and `aria-busy` — see [Button](../Button/readme.md))
- the cancel button is disabled
- `Esc` and an overlay click do not close the dialog, so a repeated
  confirmation cannot start a second request

## Props

For prop types please see [types.ts](./types.ts)

## Model

- `modelValue: boolean` (required) — dialog visibility

## Events

- `confirm` — when the confirm button is clicked (the dialog stays open, close
  it via the model after the confirmed action finishes)
- `cancel` — when the dialog is closed without confirmation
