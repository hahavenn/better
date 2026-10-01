# TransitionFade

A thin wrapper over the built-in `<Transition>` that fades its content.

By default only the **enter** phase is animated (a fade via the
`--transition__fade` token) — the element appears smoothly but is removed
instantly, so a component that closes its content on `scroll`/`resize` (e.g.
`UiDropdown`) is not kept in the DOM during a fade-out. Pass the `leave` prop
to animate the leave phase as well.

The wrapper renders no element of its own: `<Transition>` requires a single
root child, so exactly one element (or component) must be passed through the
default slot.

## Usage

```html
<!-- Enter-only fade (default) -->
<UiTransitionFade>
  <div v-if="open">Content</div>
</UiTransitionFade>

<!-- Enter + leave fade -->
<UiTransitionFade leave>
  <div v-if="open">Content</div>
</UiTransitionFade>
```

## Props

- `leave?: boolean` — animate the leave phase too (default `false`)

## Behavior

- Enter is a pure opacity fade (`opacity 0.15s ease`) using the
  `--transition__fade` token
- Without `leave` the element is removed instantly (the enter-only name
  overrides the global `* { transition: all 0.15s }` with `transition: none`)
- With `leave` the element fades out and ignores pointer events while leaving
- The animation is disabled under `prefers-reduced-motion: reduce`

## Notes

The transition classes are declared globally (a plain `<style>` block), because
`<Transition>` applies them to the element coming from the slot — that element
is owned by the parent, so a scoped rule would not match it.
