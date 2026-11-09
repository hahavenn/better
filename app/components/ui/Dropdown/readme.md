# Dropdown

This component is used to show additional content below a trigger element.

The panel is `position: fixed` with coordinates computed from the trigger on
open — it is never clipped by ancestors' `overflow` (e.g. a scrolling list the
trigger lives in). When there is no room below the trigger, the panel flips
above it. If it does not fit on either side, it uses the side with more room,
caps its height at the viewport edge and becomes vertically scrollable with
the project's thin neutral scrollbar.

By default, the panel fills its available horizontal width up to `var(--s-18)`. With `match-trigger-width`, it instead matches the trigger root width. In both modes it shrinks near a viewport edge to preserve a `var(--s-2)` gap instead of overflowing.

The panel position is fixed on open: any `scroll` of an outside scrolling ancestor and any viewport width change closes the panel instead of dragging it along with the trigger. Scrolling inside an overflowing panel keeps it open. A height-only viewport resize keeps it open because mobile browsers emit one when the on-screen keyboard appears.

On open the panel fades in through `UiTransitionFade` (a pure opacity fade,
`--transition__fade`); closing is instant. The fade is disabled under
`prefers-reduced-motion: reduce`.

The component provides two slots:

- `trigger` — the element that toggles the dropdown on click. It receives slot props: `open` (current dropdown state, useful for `aria-expanded`) and `toggle` (function to toggle the dropdown)
- default — the content shown inside the dropdown panel

## Usage

```html
<UiDropdown
  :outside-close="true"
  align="right"
>
  <template #trigger="{ open, toggle }">
    <UiButton
      :aria-expanded="open"
      @click="toggle"
      >Open</UiButton
    >
  </template>

  <!-- dropdown content goes here -->
</UiDropdown>
```

The dropdown can always be closed with `Esc`; closing on click outside is controlled by the `outside-close` prop.

The component emits `open-change` with the current boolean state after every open or close, including closing through `Esc`, an outside click, scrolling or a viewport width change.

## Model

- `v-model:open` — current panel visibility (default `false`). Without a bound model, the component keeps the same local open state as before. A parent may control the model to close the panel after a successful action or keep it open after a failure. User-driven closing remains blocked while `is-loading` is `true`; programmatic model changes remain the parent's responsibility.

## Caveats

No ancestor of the trigger may have `transform`, `filter`, `backdrop-filter`,
`will-change` (with `transform`/`perspective`/`filter`), `contain`, `container-type`
or `content-visibility` — any of these turns the ancestor into a containing
block for fixed descendants, so the panel starts positioning against that
ancestor instead of the viewport and may be clipped again. In dev every open
checks the ancestors and logs a `console.warn` when it finds one.

## Props

- `outsideClose?: boolean` — close on a click outside the component (default
  `true`)
- `align?: "left" | "right"` — align the corresponding panel edge with the
  trigger (default `"left"`)
- `isLoading?: boolean` — show the same animated gradient outline as `UiContainer`, mark the panel busy and make its content inert until loading finishes. The outline does not add scrollbars; a panel that already overflows remains scrollable. An open loading dropdown cannot be closed by its trigger, `Esc`, an outside click, scrolling or a viewport width change (default `false`)
- `matchTriggerWidth?: boolean` — match the panel width to the trigger root instead of using the default `var(--s-18)` maximum. The panel may still shrink to preserve its viewport gap (default `false`)

## Exposed methods

- `toggle()` — opens or closes the panel; the trigger slot normally calls the
  same function received in its slot props
