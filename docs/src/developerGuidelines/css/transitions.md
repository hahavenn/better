# Transitions

Shared transition tokens and page-transition classes are defined in [`app/assets/transitions/index.css`](https://github.com/hahavenn/better/blob/main/app/assets/transitions/index.css).

<<< ../../../../app/assets/transitions/index.css

## Tokens

- `--transition__0` is the general `all 0.15s` transition applied globally by [`app/assets/main.css`](https://github.com/hahavenn/better/blob/main/app/assets/main.css).
- `--transition__toast` animates toast opacity and movement.
- `--transition__fade` animates opacity for page navigation.

Use the corresponding shared token instead of repeating its duration and easing. Snippets are defined in `.vscode/transitions.code-snippets`.

## Page transitions

Page navigation uses a fade configured by `app/app.vue` on `<NuxtPage>` with `name: "page"` and `mode: "out-in"`. The outgoing page finishes first, then the incoming page enters. `onBeforeEnter` awaits `finalizePendingLocaleChange()` so `i18n.skipSettingLocaleOnNavigate` does not translate the outgoing page before it disappears.

A page must render a single root element because `<Transition>` cannot animate a fragment. A page rooted at `<ClientOnly>`, which renders a fragment, therefore needs an explicit wrapper.

## Reduced motion

The page fade is disabled under `prefers-reduced-motion: reduce`. Any new animation or transition that is not already covered by shared styles must provide an equivalent reduced-motion fallback.
