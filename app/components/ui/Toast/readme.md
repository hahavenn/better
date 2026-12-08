# Toast ui components

Toast notifications of four types (`success`, `info`, `warning`, `error`).

- [Usage](#usage)
- [Showing a toast](#showing-a-toast)
- [Props](#props)
- [Events](#events)
- [Behavior](#behavior)
- [Accessibility](#accessibility)
- [Animation](#animation)

## Usage

Mount the host once, e.g. in `app/app.vue` — it renders the toast queue
teleported to `body`:

```html
<UiToastHost />
```

Show toasts from anywhere with the `useToast` composable (a stateless wrapper
over the toasts store):

```typescript
import useToast from "~/composables/useToast.ts";

const { show, dismiss } = useToast();

const toast = show({
  type: "success",
  description: "Your changes have been saved.",
});

// Dismiss ahead of the auto-dismiss delay
if (toast) {
  dismiss(toast.id);
}
```

## Showing a toast

- `type` — `success` | `info` | `warning` | `error`; it defines the semantic palette (green, cyan, amber or red respectively), the leading icon and the ARIA role, matching `UiAlert`
- `description` — the toast text
- `title?` — optional title; when it is not passed the host falls back to the
  localized type name (`toasts.success`, `toasts.info`, ...)
- `duration?` — auto-dismiss delay in milliseconds (default `8000`); see
  [Behavior](#behavior)

`show` returns the created or deduplicated toast, or `null` when the user's
settings suppress its type.

## Props

`UiToast` (rendered by the host, not usually used directly):

- `type: ToastType` — toast type
- `title: string | null` — toast title, hidden when `null`
- `description: string` — toast text
- `duration: number` — auto-dismiss delay in milliseconds

For prop types please see [types.ts](./types.ts).

## Events

- `close` — emitted by `UiToast` when the close button is clicked or the
  auto-dismiss delay elapses; the host removes the toast from the queue

## Behavior

- At most **3 toasts** are rendered at once; the rest wait in the store queue
  and appear as the visible ones are dismissed
- Authenticated users can independently disable `success` and `info` toasts;
  `warning` and `error` toasts are always enqueued
- Each toast auto-dismisses after its `duration`; the countdown is **paused**
  while the toast is hovered or focused and resumes from the remaining time
  when the interaction ends
- Only the close button is available — toasts carry no action buttons
- The card uses the same background and text palette as `UiAlert`: success is green, info cyan, warning amber and error red. The component directly selects that palette's `bg-default` and `text-default` tokens. The leading icon uses the palette's default text color. The close button is transparent at rest and always uses the toast's semantic palette, independently of the application thematic color, including hover, active and keyboard-focus states. Light and dark values come from the shared palettes through `prefers-color-scheme`
- Positioning: bottom-right on tablet and desktop (`width >= 48rem`), bottom-center on mobile (`width < 48rem`)

## Accessibility

- Errors use `role="alert"` (interrupts), the other types use `role="status"`
  (announced politely)
- The close button is an icon-only control with an accessible name
  (`toasts.close` from the global locale files)
- The countdown pause covers both hover and keyboard focus, so a toast does not
  disappear while the user is interacting with it

## Animation

Toasts fade in and out with a slight downward shift, using the
`--transition__toast` token; the move transition animates the remaining toasts
as the queue shifts. All animations are disabled under
`prefers-reduced-motion: reduce`.

When the application upload panel is visible, `--uploads-panel-height` offsets the toast host upward by the panel's full height, including padding and borders, plus a spacing-token gap so notifications do not cover collapsed or expanded transfer controls. The offset follows panel resizing and returns to zero when the panel is absent. The token defaults to zero outside that panel lifecycle.

An active modal globally suppresses the inherited upload-panel offset for every consumer; inert suspended previews do not. The uploads panel continues measuring on html, so closing the final modal restores its latest height automatically. See [dialog positioning](../Dialog/readme.md#global-modal-positioning).
