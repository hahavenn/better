# SelectionActions

`SelectionActions` is the shared application indicator and action dropdown for the active selection in `useSelectionStore`. It renders in `body`, centered at `calc(var(--header-size) + var(--s-3))`, so the application header remains unobstructed.

The indicator and dropdown panel both expand to their shared maximum width `var(--s-18)`. Near viewport edges they shrink to fit the available width.

The component reads `selectedIds.length` directly from the store but does not decide when it is visible. The owning selectable feature mounts it with `v-if` according to `isActive`; an empty selection remains visible as `Selected — 0`. When no default-slot actions are provided, the left side is a static selection summary and no empty dropdown can be opened.

## Usage

```html
<SelectionActions v-if="selectionActive" />
```

Pass actions when the consumer has real bulk operations:

```html
<SelectionActions
  v-if="selectionActive"
  v-model:open="actionsOpen"
  :is-loading="isActionPending"
>
  <UiButton @click="runAction">Run action</UiButton>
</SelectionActions>
```

## Active outline

The indicator always shows the existing animated gradient outline with a random variant while it is mounted. This means that selection mode is active; it does not mark the component as busy, set `aria-busy`, or use a wait cursor. Existing global reduced-motion behavior applies to the animation.

## Props

- `is-loading?: boolean` — an action is in flight (default `false`). It makes the dropdown content inert, marks the panel busy, disables both trigger controls, and blocks user-driven closing through the trigger, reset, `Escape`, outside click, external scroll, or viewport-width changes. It does not control the persistent active outline.

## Model

- `v-model:open` — dropdown visibility (default `false`). The consumer closes it after a successful action and may keep it open after a failure. Programmatic changes remain possible while loading and are the consumer's responsibility.

## Store interaction

The displayed count reacts to `useSelectionStore().selectedIds`. The close button first changes `open` to `false` and then calls `selectionStore.reset()`, clearing the IDs and ending selection mode. While `is-loading` is true, reset is disabled.

## Slots

- default — optional actions rendered inside the dropdown panel. Without this slot, the count remains visible but the left side is non-interactive and does not open a panel.

## Accessibility and focus

When actions exist, the left button exposes `aria-expanded` and `aria-controls`, has visible selected-count text, and switches between `expand_circle_down` and `expand_circle_up`; without actions the same text is a non-interactive summary. The icon-only reset button has a localized accessible name. `UiDropdown` provides keyboard closing and restores focus to the left trigger when focus was inside the panel as it closed.
