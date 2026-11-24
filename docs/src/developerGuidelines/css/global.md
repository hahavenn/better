# Global styles

[`app/assets/main.css`](https://github.com/hahavenn/better/blob/main/app/assets/main.css) is the single global CSS entry point registered by `nuxt.config.ts`. It imports the transition, size, color, shadow, loading and typography stylesheets.

## Base rules

The universal rule applies `border-box`, removes default margin and padding, sets the system font stack, establishes the default text color and typography, and uses `--transition__0`. Lists and links also receive a small reset.

Links use the shared focus outline on `:focus-visible`. Smooth scrolling is enabled only when the operating system has not requested reduced motion. The authenticated user's animation setting is rendered during SSR as `data-animations-disabled="true"` on `html`; the corresponding global rule forces instant scrolling and disables transitions and animations on elements and pseudo-elements.

## Application root

Nuxt renders the application into `#__better`, whose global layout establishes the page column, spacing, minimum viewport height and `--surface-page` background (`#f0f0f0` in light mode and `#121212` in dark mode), independently of the neutral control palette. The `fullscreen-mode` body class hides the application header and space-bound controls while preserving the space content.

## Accessibility utility

The `a11y_visible` class visually hides content while keeping it available to assistive technologies. Use it for accessible text that should not be visible, such as the label of an icon-only control; do not use it to hide ordinary content or interactive elements.

## Global tokens

`main.css` owns the global stacking tokens `--z-header`, `--z-dialog` and `--z-toast`, plus `--header-size` and the light/dark `--ui-container-bg` surface used by `UiContainer` and controls rendered over that surface. Containers and the application header are white in light mode and retain their `#272727` fill in dark mode. See the [z-index documentation](./zIndex.md) for the stacking order.
