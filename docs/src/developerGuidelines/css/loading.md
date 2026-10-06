# Loading visuals

Shared loading visuals are defined in [`app/assets/loading/index.css`](https://github.com/hahavenn/better/blob/main/app/assets/loading/index.css).

<<< ../../../../app/assets/loading/index.css

## Outline

Add `loading_outline` and a `loading_gradient-<n>` modifier to a positioned loading region. The pseudo-element draws a ring without changing the element's size. The twelve variant numbers are mirrored by `LOADING_GRADIENT_TYPES` in [`app/constants/loading/gradientTypes.ts`](https://github.com/hahavenn/better/blob/main/app/constants/loading/gradientTypes.ts) and typed by `LoadingGradientType` from [`app/types/loading/gradientTypes.ts`](https://github.com/hahavenn/better/blob/main/app/types/loading/gradientTypes.ts).

`useLoadingGradient` selects a different random variant for each consecutive load. `UiContainer` applies the outline and keeps it visible for at least `LOADING_MIN_DURATION` (150 ms, defined in [`app/constants/loading/minDuration.ts`](https://github.com/hahavenn/better/blob/main/app/constants/loading/minDuration.ts)) through `useMinLoadingDuration`, preventing a one-frame flash. Only the visual signal is held; blocking through `inert` follows the raw loading state and ends immediately.

Application code should normally register loading work through `useContainerLoading` instead of applying these classes directly.

## Spinner

Add `loading_spinner` to an icon that should rotate while loading, such as the `progress_activity` icon used by `UiButton` and `UiInput`.

Both loading animations are disabled under `prefers-reduced-motion: reduce`.
