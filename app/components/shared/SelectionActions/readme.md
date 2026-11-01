# SelectionActions

`SelectionActions` is the shared application indicator and action dropdown for an active feature-owned selection. It renders in `body`, centered at `calc(var(--header-size) + var(--s-3))`, so the application header remains unobstructed.

The indicator and dropdown panel both expand to their shared maximum width `var(--s-18)`. Near viewport edges they shrink to fit the available width.

The component does not own or import selection state. The selectable feature decides where that state lives, mounts the component according to its active mode, passes the current count, renders its bulk actions, and handles the `reset` event. An active empty selection therefore remains visible as `Selected — 0`. When no default-slot actions are provided, the left side is a static selection summary and no empty dropdown can be opened.

## Usage

```html
<SelectionActions
  v-if="selectionActive"
  reset-action-log="item.selection.reset"
  :selected-count="selectedIds.length"
  @reset="resetSelection"
/>
```

Pass actions when the consumer has real bulk operations:

```html
<SelectionActions
  v-if="selectionActive"
  reset-action-log="item.selection.reset"
  v-model:open="actionsOpen"
  :is-loading="isActionPending"
  :selected-count="selectedIds.length"
  @reset="resetSelection"
>
  <UiButton @click="runAction">Run action</UiButton>
</SelectionActions>
```

## Active outline

The indicator always shows the existing animated gradient outline with a random variant while it is mounted. This means that selection mode is active; it does not mark the component as busy, set `aria-busy`, or use a wait cursor. Existing global reduced-motion behavior applies to the animation.

## Props

- `selected-count: number` — number displayed by the selection indicator.
- `reset-action-log: string` — stable feature-level action-log target placed on the reset button.
- `is-loading?: boolean` — an action is in flight (default `false`). It makes the dropdown content inert, marks the panel busy, disables both trigger controls, and blocks user-driven closing through the trigger, reset, `Escape`, outside click, external scroll, or viewport-width changes. It does not control the persistent active outline.

## Model and events

- `v-model:open` — dropdown visibility (default `false`). The consumer closes it after a successful action and may keep it open after a failure. Programmatic changes remain possible while loading and are the consumer's responsibility.
- `reset` — emitted after the component closes its dropdown in response to the reset button. The owning feature clears its selection and ends its mode. It is not emitted while loading.

## Slots

- default — optional actions rendered inside the dropdown panel. Without this slot, the count remains visible but the left side is non-interactive and does not open a panel.

## Accessibility and focus

When actions exist, the left button exposes `aria-expanded` and `aria-controls`, has visible selected-count text, and switches between `expand_circle_down` and `expand_circle_up`; without actions the same text is a non-interactive summary. The icon-only reset button has a localized accessible name. `UiDropdown` provides keyboard closing and restores focus to the left trigger when focus was inside the panel as it closed.
