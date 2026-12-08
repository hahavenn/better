# UiSlider

Numeric range control with native pointer and keyboard behavior. Use `v-model` for live values and `@change` for accepted changes. The caller supplies a localized `label` and CSS `background`; gradients and checkerboards can be passed without putting feature-specific color logic in the slider.

```vue
<UiSlider
  v-model="angle"
  label="Rotation angle"
  background="gray"
  :min="-180"
  :max="180"
  @change="acceptAngle"
/>
```

## Contract

See [types.ts](./types.ts). `modelValue: number` is required. `min` defaults to 0, `max` to 100, `step` to 1; `step="any"` uses one unit for wheel changes. `thumbBackground` defaults to transparent. `valueText` optionally supplies `aria-valuetext`. `palette` and `useThematicPalette` follow the standard shared control contract. Native attributes and listeners are forwarded to the input; class and style stay on the visual root.

`variant="default"` is rectangular; `variant="tapered"` widens from left to right with rounded ends. `thumbMinSize` and `thumbMaxSize` are size-token names, both `--s-9` by default. Different values interpolate the thumb diameter with the current position. `trackBorderColor` optionally outlines the tapered track without recoloring its thumb.

Vertical wheel up and horizontal wheel right increase by one step; the opposite directions decrease. The dominant axis wins. Active wheel input prevents scrolling the containing panel; Ctrl+wheel remains available to the browser. Bounds and step alignment follow the native range input. Disabled controls ignore pointer, keyboard, wheel and synthetic changes, including an enclosing disabled fieldset.

The component emits `update:modelValue(number)` for live changes and `change(number)` on native completion or an accepted wheel step. It has no public slots, exposed methods or provide/inject API.
