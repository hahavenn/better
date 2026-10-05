# Slash switcher

A compact group of text buttons separated by vertical slashes. It is intended
for switching between a small number of mutually exclusive views or modes.

## Usage

```html
<UiSwitcherSlash
  v-model="activeOption"
  :options="options"
  title="Display mode"
/>
```

The required model and every option use the `SwitcherOption` shape:
`{ name: string, value: string }`. Clicking an option replaces the model with
that option object.

## Props

- `options: SwitcherOption[]` (required) — displayed options
- `title: string` (required) — accessible name of the options group
- `disabled?: boolean` — disables every option button

The component renders a semantic `fieldset`; its legend is visually hidden
but available to assistive technology. The active option is highlighted, and
all options remain native keyboard-operable buttons.
