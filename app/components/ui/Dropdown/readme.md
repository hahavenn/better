# Dropdown

This component shows additional content next to a trigger element, below it by default.

The panel is `position: fixed` with coordinates computed from the trigger on open — it is never clipped by ancestors' `overflow` (e.g. a scrolling list the trigger lives in). The `side` prop selects the preferred vertical side: `"bottom"` by default, or `"top"` to open upward. When there is no room on the preferred side, the panel flips to the opposite side if it fits there. If it does not fit on either side, it uses the side with more room, caps its height at the viewport edge and becomes vertically scrollable with the project's thin palette-colored scrollbar.

By default, the panel fills its available horizontal width up to `var(--s-18)`. With `fit-content`, it uses the intrinsic width of its content, including the panel padding and border. With `match-trigger-width`, it matches the trigger root width; this mode takes priority over `fit-content` when both are enabled. Every mode shrinks near a viewport edge to preserve a `var(--s-2)` gap instead of overflowing. Sizing props can change while the panel is open. An open content-sized panel also remeasures its placement when its content size changes, preserving alignment and vertical fit; its ResizeObserver disconnects on close, sizing-mode change and unmount.

With `align="center"`, the panel is centered horizontally on the trigger root and may use the full viewport width, keeping the same edge gaps. Near an edge it shifts inward instead of shrinking to the space on just one side of the trigger.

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

## Palette border

`useThematicPalette?: boolean` defaults to `true`. Omission uses the shared thematic palette before `palette` for the panel's 2px `border-default` outline and internal scrollbar thumb (`border-active`). The same flag is forwarded to its internal UiCustomScroll: the trigger and slotted controls resolve their own flags independently, also defaulting to thematic coloring. Without a provider, explicit `palette` still applies; when both are absent the border matches the panel surface. Loading keeps its independent 2px animated gradient.

Disable thematic coloring with `:use-thematic-palette="false"` and pass `palette` explicitly to color the panel's 2px border with that palette's `border-default` token. This selects a color without forcing keyboard focus. With `useThematicPalette` false or no provider, omitting `palette` matches the border to the panel's `--surface-default` background, keeping its edge continuous with the shadow; explicitly passing `neutral` uses `neutral-border-default`. The panel uses `--surface-default`, independently of control palettes. The panel surface remains unchanged; the scrollbar uses the same effective palette, or the default palette when none applies; slotted controls resolve their own palettes.

The dropdown does not read its trigger's palette. Bind the same value at the call site when they should share a palette:

```html
<UiDropdown
  :palette="palette"
  :use-thematic-palette="false"
>
  <template #trigger="{ open, toggle }">
    <UiButton
      :aria-expanded="open"
      :palette="palette"
      :use-thematic-palette="false"
      @click="toggle"
      >Open</UiButton
    >
  </template>
  <!-- dropdown content goes here -->
</UiDropdown>
```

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

- `useThematicPalette?: boolean` — use the shared thematic palette for the panel border and scrollbar ahead of `palette`; does not propagate to the trigger or slotted content (default `true`)
- `palette?: AutoGeneratedPalettes` — optional panel outline and scrollbar palette; explicitly passed values use `border-default` and `border-active` respectively. Without an effective palette the border matches the panel surface. The trigger palette must be wired by the caller
- `outsideClose?: boolean` — close on a click outside the component (default
  `true`)
- `align?: "left" | "center" | "right"` — align the corresponding panel edge or center with the trigger; centered panels shift inward near viewport edges (default `"left"`)
- `side?: "top" | "bottom"` — preferred vertical side; the panel can flip when needed to fit the viewport (default `"bottom"`)
- `isLoading?: boolean` — show a 2px animated gradient outline along the panel border, mark the panel busy and make its content inert until loading finishes. The outline does not add scrollbars; a panel that already overflows remains scrollable. An open loading dropdown cannot be closed by its trigger, `Esc`, an outside click, scrolling or a viewport width change (default `false`)
- `fitContent?: boolean` — size the panel to its content with the same viewport limits; reactive while open, lower priority than `matchTriggerWidth` (default `false`)
- `matchTriggerWidth?: boolean` — match the panel width to the trigger root instead of using the default `var(--s-18)` maximum. The panel may still shrink to preserve its viewport gap (default `false`)

## Exposed methods

- `toggle()` — opens or closes the panel; the trigger slot normally calls the
  same function received in its slot props

## Scroll ownership

Scrolling inside the open panel keeps it open. A non-loading panel closes when a scroll on the window, document or a scrollable trigger ancestor moves its trigger. Scroll events from the trigger itself or unrelated descendants, including horizontal input scrolling on blur, do not close the menu. The loading state retains the existing closure guards.

Panel fitting uses visual viewport bounds, including keyboard offsets, caps height and flips the preferred side when needed. Escape is handled by events bubbling through this dropdown so nested dialogs/popups keep their own keyboard ownership. Height-only viewport changes refit an open panel; a layout width change closes a non-loading panel.
