# Dialog ui component

Modal dialog primitive: renders an overlay with a dialog window teleported to
`body` and handles focus management and accessibility

- [Usage](#usage)
- [Props](#props)
- [Model](#model)
- [Events](#events)
- [Slots](#slots)
- [Loading state](#loading-state)
- [Animation](#animation)

## Usage

```html
<UiDialog v-model="isOpen">
  <h2 :id="titleId">Title</h2>
  <p :id="descriptionId">Description</p>
  <UiButton @click="isOpen = false">Close</UiButton>
</UiDialog>
```

```typescript
import {
  UiDialogDescriptionIdKey,
  UiDialogTitleIdKey,
} from "~/components/ui/Dialog/provideInject";

const titleId = inject(UiDialogTitleIdKey, "");
const descriptionId = inject(UiDialogDescriptionIdKey, "");
```

The ids are provided via provide/inject (see [provideInject.ts](./provideInject.ts))
and are used to wire `aria-labelledby` / `aria-describedby` of the dialog window.

## Behavior

- `Teleport` to `body` — the dialog is not affected by parents' `z-index` or `overflow`
- On open: focus moves to the first focusable element
  inside the dialog (or to the dialog container itself when there is none)
- On close: focus returns to the
  element that was focused before opening (if it is still in the document)
- `Esc` and a click on the overlay close the dialog and emit `cancel`
- `Tab` / `Shift+Tab` are trapped inside the dialog
- `aria-describedby` is only set when an element with the `descriptionId` id
  exists in the dialog content

## Props

For prop types please see [types.ts](./types.ts)

## Model

- `modelValue: boolean` (required) — dialog visibility

## Events

- `cancel` — when the dialog is closed via `Esc` or an overlay click

## Slots

- `default` — dialog content; use the provided `titleId` / `descriptionId`
  (see [provideInject.ts](./provideInject.ts)) to wire `aria-labelledby` /
  `aria-describedby`

## Loading state

`isLoading` marks the dialog as busy while the operation it was opened for is
running:

- closing is blocked — `Esc` and an overlay click do nothing, so the pending
  operation stays on screen (the model can still be reset programmatically by
  the parent when the operation finishes)
- the dialog window is marked with `aria-busy`
- focus moves to the dialog container — the dialog controls are usually
  disabled while loading, so the focus would otherwise be dropped to the body
  and the focus trap would lose the dialog

## Animation

The overlay (and the dialog window with it) fades in on open and fades out on
close through `UiTransitionFade` with the `leave` prop (the `--transition__fade`
token). While leaving, the overlay ignores pointer events, so a click during the
fade-out cannot trigger a second close. The animation is disabled under
`prefers-reduced-motion: reduce`.
