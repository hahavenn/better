# SelectionActions

`SelectionActions` is the shared application indicator and action dropdown for an active feature-owned selection. It uses [`ContextBar`](../ContextBar/readme.md) for its teleported visual shell and close control. The shared position is below the application header in normal mode and in a reserved top row in fullscreen.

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
  :delete-action="requestSelectedDeletion"
  delete-action-log="item.selection.delete.request"
  reset-action-log="item.selection.reset"
  v-model:open="actionsOpen"
  :is-loading="isActionPending"
  :selected-count="selectedIds.length"
  @reset="resetSelection"
>
  <UiButton @click="runAction">Run action</UiButton>
</SelectionActions>
```

## Delete keyboard action

While mounted below an active-space shortcut owner, `SelectionActions` owns the `Delete` key. Pass the optional `delete-action` callback when the selected entity supports bulk deletion. The callback is invoked only while at least one entity is selected and the component is not loading. It should use the same feature handler as the visible delete action so feature-specific guards, confirmation settings, pending state, and feedback stay centralized. Pass the same stable semantic target used by the visible delete control through `delete-action-log`, so keyboard and pointer activation produce one equivalent action log each.

When `delete-action` is omitted, the active selection still consumes the shortcut as a no-op. It never falls through to deletion of the surrounding space or another parent entity. Outside an active `SelectionActions`, the surrounding owner retains its normal `Delete` behavior.

## Thematic palette

By default, apply the shared thematic palette to the count and reset buttons, including their text, icons and interactive/disabled states. The vertical divider between them also uses the resolved palette's default border color. Both buttons have transparent resting backgrounds over the shared surface background (white in the light scheme). Set `:use-thematic-palette="false"` to use the ordinary neutral palette. The static summary shown without slot actions remains neutral. The persistent gradient outline is independent of this setting.

Slot actions remain feature-owned: slotted controls use their thematic default. A required fixed color needs an explicit `:use-thematic-palette="false"` together with its `palette`. Transparent resting menu buttons can retain `no-background`; their hover, active and focus states follow the resolved palette. The dropdown panel palette is independent of these buttons.

## Active outline

The indicator always shows the existing animated gradient outline with a random variant while it is mounted. This means that selection mode is active; it does not mark the component as busy, set `aria-busy`, or use a wait cursor. Existing global reduced-motion behavior applies to the animation.

## Props

- `delete-action?: () => void` — feature-owned action invoked by the `Delete` key while `selected-count` is positive and the component is not loading. Omit it when selected entities do not support deletion; the active selection still blocks parent deletion.
- `delete-action-log?: string` — stable feature-level action-log target recorded before an available Delete shortcut runs. Use the visible delete control's target; omit it together with `delete-action` when deletion is unsupported.
- `selected-count: number` — number displayed by the selection indicator.
- `reset-action-log: string` — stable feature-level action-log target placed on the reset button.
- `use-thematic-palette?: boolean` — use the shared thematic palette for both indicator buttons and their divider (default `true`); does not propagate into slot actions.
- `is-loading?: boolean` — an action is in flight (default `false`). It makes the dropdown content inert, marks the panel busy, disables both trigger controls, and blocks the Delete shortcut and user-driven closing through the trigger, reset, `Escape`, outside click, external scroll, or viewport-width changes. It does not control the persistent active outline.

## Model and events

- `v-model:open` — dropdown visibility (default `false`). The consumer closes it after a successful action and may keep it open after a failure. Programmatic changes remain possible while loading and are the consumer's responsibility.
- `reset` — emitted after the component closes its dropdown in response to the reset button. The owning feature clears its selection and ends its mode. It is not emitted while loading.

## Slots

- default — optional actions rendered inside the dropdown panel. Without this slot, the count remains visible but the left side is non-interactive and does not open a panel.

## Accessibility and focus

When actions exist, the left button exposes `aria-expanded` and `aria-controls`, has visible selected-count text, and switches between `expand_circle_down` and `expand_circle_up`; without actions the same text is a non-interactive summary. The icon-only reset button has a localized accessible name. `UiDropdown` provides keyboard closing and restores focus to the left trigger when focus was inside the panel as it closed.

## Exclusive context ownership

The visual component does not open, register or arbitrate application modes. Features use `useSelectionContext` or another `useContextMode` owner before rendering it. Closing the panel must complete the feature mode. The application Escape handler gives an open actions dropdown priority, then closes the active mode through its guard. A blocking mutation must set both the feature pending state and `is-loading`; lifecycle cleanup still forcibly releases the owner. Captured async results must be rejected after activation changes.
