# Container

A content wrapper with padding, rounded corners, a shared background, optional border and region loading feedback.

- [Usage](#usage)
- [Loading state](#loading-state)
  - [Colors](#colors)
  - [Loading from child components](#loading-from-child-components)
- [Props](#props)

## Usage

```html
<UiContainer>
  <!-- content goes here -->
</UiContainer>
```

The container always uses the shared `--ui-container-bg` token: white (`#ffffff`) in light mode and `#272727` in dark mode. The application header uses the same background. The outer page uses `--surface-page`: `#f0f0f0` in light mode and `#121212` in dark mode.

The container always reserves space for its border, using its background color when `with-border` is not set so toggling the prop does not shift the layout. Pass `with-border` to make the border visible. When `attached-to` is also set, the border on the attached side stays background-colored:

```html
<UiContainer
  attached-to="top"
  with-border
>
  <!-- the top border is omitted -->
</UiContainer>
```

## Loading state

`isLoading` paints a moving gradient outline along the container contour and a
soft outer glow of the same colors, and makes the content inactive:

```html
<UiContainer
  :is-loading="isCreating"
  :gradient-type="1"
>
  <!-- content goes here -->
</UiContainer>
```

- the outline is drawn by a pseudo-element along the outer edge of the reserved border and the glow by `box-shadow` — the container size never changes and the layout does not shift
- the outline itself is shared and defined in
  [app/assets/loading/index.css](https://github.com/hahavenn/better/tree/main/app/assets/loading/index.css)
  (the `.loading_outline` class and the `.loading_gradient-<n>` modifiers);
  only the glow is container-specific
- the gradient rotates around the contour (disabled for users with
  `prefers-reduced-motion: reduce`)
- the content is blocked from interaction: the `inert` attribute takes it out
  of the tab order, blocks clicks and hides it from assistive techs, while the
  container shows the `wait` cursor
- the loading is announced to screen readers by a visually hidden
  `role="status"` region, while `aria-busy` marks the container as updating
- the outline is held for at least `LOADING_MIN_DURATION` (150 ms, see
  [app/constants/loading/minDuration.ts](https://github.com/hahavenn/better/tree/main/app/constants/loading/minDuration.ts))
  once the loading stops, so a request that resolves instantly still produces
  a visible outline instead of a one-frame flicker. Only the outline (with its
  glow, the `wait` cursor, `aria-busy` and the `role="status"` region) is
  held: the `inert` block and the `isLoading` exposed to descendants follow
  the raw state and stop right away
- pass `blocking: false` to show only the outline — the content stays
  interactive and never becomes `inert` (the `wait` cursor still covers the
  container, since it belongs to the outline itself):

  ```html
  <UiContainer :is-loading="isPageLoading" :blocking="false">
    <!-- content goes here -->
  </UiContainer>
  ```

  Use it for indicators the user does not wait for — e.g. a global navigation
  outline while the next route is being resolved. It only affects the
  `isLoading` prop: operations registered through `useContainerLoading` carry
  their own `blocking` option

### Colors

`gradientType` picks the color pair of the outline — each number mixes two
project palette colors that sit far apart in the spectrum, so they stay
distinguishable from each other. When `gradientType` is not passed, a random
variant is picked on the client and re-picked on every load (always different
from the previous one, so two consecutive outlines never share the same color
pair):

| Type | Colors             |
| ---- | ------------------ |
| `0`  | azure and violet   |
| `1`  | cyan and red       |
| `2`  | lime and vermilion |
| `3`  | yellow and blue    |
| `4`  | green and orange   |
| `5`  | indigo and magenta |
| `6`  | green and violet   |
| `7`  | cyan and orange    |
| `8`  | azure and magenta  |
| `9`  | amber and indigo   |
| `10` | red and azure      |
| `11` | yellow and violet  |

### Loading from child components

A descendant of `UiContainer` can turn the loading state on for the region it
lives in — e.g. to show that a background request is updating the whole area —
through the `useContainerLoading` composable:

```html
<script
  lang="ts"
  setup
>
import useContainerLoading from "~/composables/useContainerLoading.ts";

const containerLoading = useContainerLoading();

async function duplicate() {
  await containerLoading.track(async () => {
    await store.duplicate(id);
    await store.fetch();
  });
}
</script>
```

- `track(operation, options?)` registers the operation before it starts and
  releases it in `finally`, so the outline is never left hanging; it returns
  the operation result
- `start(options?)` registers an operation manually and returns a function
  that releases it — call it exactly once, when the operation is finished.
  Use it when the operation does not fit into a single function
- operations are counted: the outline is shown while at least one of them is
  running and disappears when the last one finishes. The `isLoading` prop is
  combined with them — either one turns the loading state on
- `blocking` (default `true`) also blocks the content (`inert`, `wait`
  cursor). Pass `blocking: false` for background requests the user does not
  wait for — only the outline is shown and the content stays interactive
- outside a `UiContainer` the composable is safe to use: the outline is not
  shown, `start` returns a no-op release and `track` just runs the operation

## Props

- `with-border?: boolean` — show the neutral border while keeping its attached side matched to the container background (default `false`).

For all prop types and descriptions see [types.ts](./types.ts).
