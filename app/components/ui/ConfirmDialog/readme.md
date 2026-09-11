# ConfirmDialog ui component

Confirmation dialog: title, description and confirm / cancel buttons. A thin
wrapper over [UiDialog](../Dialog/UiDialog.vue) — all modal behavior (focus
trap, `Esc`, overlay click, scroll lock, focus restore) is inherited from it

- [Usage](#usage)
- [Props](#props)
- [Model](#model)
- [Events](#events)

## Usage

```html
<UiConfirmDialog
  v-model="isDeleteDialogOpen"
  :title="$t('workspaces.delete_confirm_title')"
  :description="$t('workspaces.delete_confirm_description', { name })"
  :confirm-label="$t('action.delete')"
  :cancel-label="$t('action.cancel')"
  danger
  @confirm="onDelete"
/>
```

## Behavior

- `role` defaults to `alertdialog` (the dialog interrupts the user and requires
  a response)
- Focus moves to the cancel button when the dialog opens (it is the first
  focusable element in the dialog)
- The confirm button uses the `red` palette when `danger` is set
- `Esc` / overlay click / cancel button close the dialog and emit `cancel`

## Props

For prop types please see [types.ts](./types.ts)

## Model

- `modelValue: boolean` (required) — dialog visibility

## Events

- `confirm` — when the confirm button is clicked (the dialog stays open, close
  it via the model after the confirmed action finishes)
- `cancel` — when the dialog is closed without confirmation
