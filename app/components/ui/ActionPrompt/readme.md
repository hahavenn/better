# UiActionPrompt

`UiActionPrompt` is a neutral non-modal action card fixed near the bottom edge of the viewport. It is suitable for cookie-style notices, onboarding offers and other prompts that must not block the application behind them. The component owns presentation and two action controls only; consumers own all text, state changes and feature behavior.

Its actions match ordinary `UiConfirmDialog` colors: the secondary button uses a transparent neutral palette, and the primary button uses a filled green palette. Both palettes are fixed independently of the application's thematic color.

## Model and props

- `v-model: boolean` — controls whether the prompt is rendered. The component never closes itself after an action.
- `inline?: boolean` — defaults to false. Enable it inside dialogs to keep the prompt in normal flow and its buttons inside the dialog focus trap.
- `label: string` — required accessible name exposed as the prompt region's `aria-label`.
- `pending-action?: "primary" | "secondary" | null` — marks one action as loading and disables both actions until the consumer clears it. Defaults to `null`.
- `primary-disabled?: boolean` and `secondary-disabled?: boolean` — disable an individual action. Both default to `false`.

## Slots

- default — arbitrary prompt content. The consumer may provide text or richer non-interactive markup.
- `primary` — arbitrary visible content of the primary button.
- `secondary` — arbitrary visible content of the secondary button.

Visible button content must provide an accessible name. Feature-level action logging does not belong to this primitive; when the concrete click is hidden behind this generic component, the consumer logs the accepted result in its action handler.

## Events

- `primary` — emitted when the primary button is activated.
- `secondary` — emitted when the secondary button is activated.

Repeated activation is guarded within the current render turn. For asynchronous work, set `pending-action` synchronously in the event handler and clear it when the operation settles.

## Layout and accessibility

By default the prompt teleports to `body`, uses a named non-modal `region`, does not add an overlay, does not move focus and does not trap it. The application remains interactive while it is visible. It is bottom-right on desktop and bottom-center on tablet/mobile; toasts remain above it in the global stacking order.
