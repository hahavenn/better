# ProgressBar

`ProgressBar` renders completed and total units as segmented progress by default, or as a continuous bar when `segmented` is false. It exposes ARIA progressbar semantics, supports an optional gradient and local completion celebration, and does not own the text used to describe progress.

- [Usage](#usage)
- [Continuous and gradient progress](#continuous-and-gradient-progress)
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

## Continuous and gradient progress

Pass `:segmented="false"` for byte progress or any other measure that must not render one separator per unit. `completed` and `total` still use the same finite non-negative integer contract:

```html
<ProgressBar
  :aria="{ label: file.name }"
  :completed="bytesSent"
  :gradient="gradientType"
  :segmented="false"
  :total="file.size"
/>
```

The optional `gradient` selects one of the existing `loading_gradient-0` through `loading_gradient-11` palette pairs, or `"neutral"` for the contrasting gray palette shared with suspended upload outlines. The neutral variant is selected explicitly and is outside the random colorful palette pool. The bar does not pick or change the variant itself. The consumer owns its lifetime, so remounting a view or updating progress does not need to change colors. Omitting `gradient` uses the solid `--plt-forest-bg-default` fill in both themes, matching a forest button. Confetti remains disabled unless explicitly enabled.

Set `animated` to move the gradient smoothly to the right inside the filled part of the track. Its repeating color sequence forms a seamless CSS loop and never changes the reported progress or fill width. The default is false; switching it off freezes the current phase, and switching it back on continues from there. The prop has no visual effect without `gradient`. Upload consumers enable it during byte transfer and for neutral paused, connection-waiting and file-reselection states. Other upload states keep it still. No JavaScript animation loop or timer is used.

For an empty file, consumers can use a total of 1 and a completed value of 0 until publication, then 1 when complete. This distinguishes a pending empty file from a successfully completed upload without changing the component's zero-total behavior.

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

The track exposes `role="progressbar"`, a percentage through `aria-valuenow`, and optional `aria-label`, `aria-labelledby` and `aria-valuetext` values supplied through the consumer's `aria` prop. Use `label` for a standalone accessible name or `labelledBy` to connect a visible label. Separators and confetti are decorative and hidden from the accessibility tree.

The burst is not created when `useReducedMotion` combines either the operating-system preference or the authenticated user's disabled-animation setting into effective reduced motion. A component-local `prefers-reduced-motion` fallback also disables its CSS animation.

Gradient movement also follows `useReducedMotion`, the component-local system preference fallback and the global disabled-animation CSS rule. The color pair and byte progress remain visible when motion is disabled.

## Props

For prop types and descriptions see [types.ts](./types.ts).
