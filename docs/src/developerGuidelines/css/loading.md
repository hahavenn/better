# Loading visuals

The loading visuals are defined in [app/assets/loading/index.css](https://github.com/hahavenn/better/tree/main/app/assets/loading/index.css)

<<< ../../../../app/assets/loading/index.css

## Usage

Add the `loading_outline` class to a positioned element together with a
`loading_gradient-<n>` modifier while it is loading — the ring is drawn by the
pseudo-element and does not change the element size. The variant numbers are
mirrored by `LOADING_GRADIENT_TYPES` in
[app/constants/loading/gradientTypes.ts](https://github.com/hahavenn/better/tree/main/app/constants/loading/gradientTypes.ts)
(typed by `LoadingGradientType` from
[app/types/loading/gradientTypes.ts](https://github.com/hahavenn/better/tree/main/app/types/loading/gradientTypes.ts));
a random one is picked by the `useLoadingGradient` composable — it re-picks
the variant on every load, always different from the previous one, so two
consecutive outlines never share the same color pair.

The outline is used by `UiContainer` and `UiInput` (the `isLoading` prop of
each). Both hold it for at least `LOADING_MIN_DURATION` (150 ms, see
[app/constants/loading/minDuration.ts](https://github.com/hahavenn/better/tree/main/app/constants/loading/minDuration.ts))
through the `useMinLoadingDuration` composable — a request that resolves in a
few milliseconds would otherwise flash the ring for a single frame, which
reads as a glitch rather than as a signal. Only the outline is held: the
blocking state (`inert`, `disabled`) follows the raw loading state and stops
right away.

Add the `loading_spinner` class to an icon element while it is loading to spin
it continuously (the `progress_activity` loader of `UiButton` and `UiInput`).
Both classes disable their animation under `prefers-reduced-motion: reduce`.
