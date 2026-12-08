# UiColorPicker

Reusable color selection with a saturation/brightness square, hue slider, opacity slider and project inputs. No preset palette is included. The square exposes two accessible ranges for keyboard operation; pointer capture lets either axis change during one drag. Opacity has an accessible name and value without visible caption or numeric value.

```vue
<UiColorPicker
  v-model="color"
  v-model:format="format"
  @change="acceptColor"
/>
```

## Models and props

`modelValue: { hex: string; opacity: number }` is required. HEX is canonical six-digit sRGB with a leading hash, independent of opacity, which is a percentage from 0 to 100. `format` cycles `hex` → `rgb` → `hsl` → `hex`, defaulting to `hex`; switching representation preserves color. `open` controls the dropdown, default false. `label` names the square trigger and defaults to localized Color. `disabled` defaults to false. `palette` and `useThematicPalette` follow the common control contract. See [types.ts](./types.ts).

`UiColorPickerPanel` exposes the same value/format models and disabled/palette props for embedding without a dropdown. It has no open model or trigger label prop.

## Input and actions

HEX accepts three or six digits with an optional hash. Incomplete valid input remains editable without publishing a new color; invalid characters and excessive digits are rejected. RGB channels accept 0–255, HSL hue 0–360 and saturation/lightness 0–100. Invalid, negative, excessive or malformed channel input is rejected without an error message. Sliders update the live value; their completion publishes `change`.

The bottom actions are format switch, sample, Copy and Confirm. The format button is filled and fixed-width; the sample matches the square buttons. Copy is outlined with a transparent background. Copy uses HEX/RGB/HSL when opaque and HEXA/RGBA/HSLA when opacity is below 100%, including zero. Success announces Color copied; unavailable or denied clipboard access produces localized feedback. A pending copy is cancelled on unmount and late native results cannot show a toast.

Confirm emits the canonical selected value, closes the dropdown and restores trigger focus. Selection is live: closing the dropdown does not revert it. Escape closes this popup before an enclosing modal handles the key. Disabling the picker closes its popup and blocks all changes.

## Events and ownership

Both components emit `change(value)`, `confirm(value)`, `copy()` and their model updates. The dropdown variant also emits `openChange(boolean)`. The consuming feature owns semantic action logging; primitives do not record feature-specific targets. Neither component exposes public slots, methods or provide/inject APIs. Popup placement and themed borders belong to UiDropdown.
