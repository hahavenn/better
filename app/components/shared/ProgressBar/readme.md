# ProgressBar

`ProgressBar` renders segmented aggregate progress from completed and total item counts. It exposes native progressbar semantics, supports an optional local completion celebration, and does not own the text used to describe progress.

- [Usage](#usage)
- [Completion confetti](#completion-confetti)
- [Input validation](#input-validation)
- [Accessibility and reduced motion](#accessibility-and-reduced-motion)
- [Props](#props)

## Usage

Pass a non-negative integer total and completed count. The optional aria object connects a visible label and supplies a human-readable value description:

```html
<ProgressBar
  :aria="{
    labelledBy: headingId,
    valueText: `${completed} of ${total} complete`,
  }"
  :completed="completed"
  :total="total"
/>
```

## Completion confetti

Set `confetti` to launch a decorative burst when valid progress changes from incomplete to 100%:

```html
<ProgressBar
  confetti
  :completed="completed"
  :total="total"
/>
```

An initially complete bar does not celebrate, and enabling `confetti` while the bar is already complete does not launch a burst. Progress must first become incomplete before another completion can celebrate. Every burst generates bounded random positions and trajectories across the width of the bar. Mobile renders 48 particles; tablet and desktop render 72 through the project `48rem` breakpoint without JavaScript viewport measurements.

The layer is absolutely positioned, ignores pointer input, does not change layout, and uses `--z-sticky` so particles appear above neighboring content while remaining below the application header, dialogs, and toasts. Particles are removed after the burst.

## Input validation

`total` and `completed` must be finite non-negative integers, and `completed` must not exceed `total`. `total: 0` with `completed: 0` is valid and renders 0% without separators or confetti.

Invalid values produce a `[ProgressBar] Invalid progress values` console error for diagnostics. The rendered percentage is still constrained to the safe 0–100% range, invalid totals produce no separators, and invalid input never launches confetti.

## Accessibility and reduced motion

The track exposes `role="progressbar"`, a percentage through `aria-valuenow`, and optional `aria-labelledby` and `aria-valuetext` values supplied by the consumer. Separators and confetti are decorative and hidden from the accessibility tree.

The burst is not created when `useReducedMotion` combines either the operating-system preference or the authenticated user's disabled-animation setting into effective reduced motion. A component-local `prefers-reduced-motion` fallback also disables its CSS animation.

## Props

For prop types and descriptions see [types.ts](./types.ts).
