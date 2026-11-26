# Transitions

Shared transition tokens and page-transition classes are defined in [`app/assets/transitions/index.css`](https://github.com/hahavenn/better/blob/main/app/assets/transitions/index.css).

<<< ../../../../app/assets/transitions/index.css

## Tokens

- `--transition__0` is the general `all 0.15s` transition applied globally by [`app/assets/main.css`](https://github.com/hahavenn/better/blob/main/app/assets/main.css).
- `--transition__toast` animates toast opacity and movement.
- `--transition__fade` animates opacity for page navigation.

Use the corresponding shared token instead of repeating its duration and easing. Snippets are defined in `.vscode/transitions.code-snippets`.

## Page transitions

Page navigation uses a Vue `<Transition>` with `name: "page"` and `mode: "out-in"` around a DOM frame in `app/app.vue`. `<NuxtPage :transition="false" />` is inside that frame: the current Vue/Nuxt combination retains previous page trees when the out-in transition belongs to NuxtPage's Suspense branch. The frame is keyed by the router's current pathname; query/hash-only navigation keeps the page instance. The router value is used directly because Nuxt's deferred `useRoute` synchronizes after page rendering.

The outgoing frame finishes first, then the incoming frame enters. `onBeforeEnter` finalizes the pending locale so `i18n.skipSettingLocaleOnNavigate` does not translate the outgoing page before it disappears. The DOM frame provides a stable transition element and flex layout without requiring pages to expose their root nodes to the transition. The [memory regression](../../testing/memory.md) exercises this sequence with animations enabled; keep locale and reduced-motion behavior covered when changing it.

## Reduced motion

Effective reduced motion is enabled when the operating system reports `prefers-reduced-motion: reduce` or the authenticated user enables “Disable animations on the site”. The user setting is loaded into Pinia during SSR and exposes `data-animations-disabled="true"` on the root HTML element before the first client frame. Global styles disable CSS animations and transitions under that attribute, while component-local media queries preserve system reduced-motion support for anonymous users and before application state is available.

Any new animation or transition that is not already covered by shared styles must provide an equivalent `prefers-reduced-motion` fallback. Ordinary CSS motion needs no direct store access because the global user-setting rule covers it automatically.

CSS cannot stop motion started by JavaScript. Code using the Web Animations API, `requestAnimationFrame`, canvas, an animation library or explicit smooth scrolling must read the effective value from `useReducedMotion`. It must jump to the final state or select the non-animated alternative when reduced motion is active; components must not read the user-settings store or repeat `matchMedia` logic directly.
