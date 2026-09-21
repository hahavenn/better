# Dropdown

This component is used to show additional content below a trigger element.

The component provides two slots:

- `trigger` — the element that toggles the dropdown on click. It receives slot props: `open` (current dropdown state, useful for `aria-expanded`) and `toggle` (function to toggle the dropdown)
- default — the content shown inside the dropdown panel

## Usage

```html
<UiDropdown :outside-close="true" align="right">
  <template #trigger="{ open, toggle }">
    <UiButton :aria-expanded="open" @click="toggle">Open</UiButton>
  </template>

  <!-- dropdown content goes here -->
</UiDropdown>
```

The dropdown can always be closed with `Esc`; closing on click outside is controlled by the `outside-close` prop.

## Props

Read about props in [Dropdown component](./UiDropdown.vue)
