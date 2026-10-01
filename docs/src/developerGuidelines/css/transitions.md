# Transitions

Transitions are defined in [app/assets/transitions/index.css](https://github.com/hahavenn/better/tree/main/app/assets/transitions/index.css)

<<< ../../../../app/assets/transitions/index.css

## Default transition

Default transition is set to all elements with `*` selector in [app/app.vue](https://github.com/hahavenn/better/tree/main/app/app.vue)

## Page transitions

Page navigation is animated with a fade. `app/app.vue` sets `pageTransition` on
`<NuxtPage>` (`name: "page"`, `mode: "out-in"`); the `page-*` classes live in
`app/assets/transitions/index.css`.

`mode: "out-in"` is required: the outgoing page fades out first, then the
incoming one fades in. `onBeforeEnter` awaits `finalizePendingLocaleChange()` —
with `i18n.skipSettingLocaleOnNavigate` the locale is applied only when the
transition starts, so the outgoing page is not shown already translated.

A page must render a single root element — `<Transition>` cannot animate a
fragment, so a page rooted at `<ClientOnly>` (which renders a fragment) needs an
explicit wrapper element.

## Snippets

Snippets for transitions defined in [.vscode/transitiions.code-snippets](https://github.com/hahavenn/better/tree/main/.vscode/transitiions.code-snippets)
