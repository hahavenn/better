# Input ui component

Input component for ui

- [Usage](#usage)
- [Palette states](#palette-states)
- [Icon](#icon)
- [Props](#props)
- [Validation](#validation)
- [Loading state](#loading-state)
- [Exposed variables and methods](#exposed-variables-and-methods)
- [Events](#events)
- [Todo](#todo)

## Usage

You can use predefined input preset:

```html
<UiInput
  v-model="inputValue"
  :preset="'search'"
/>
```

Or you can use custom input:

```html
<UiInput
  v-model="inputValue"
  autocapitalize="sentences"
  label="Name"
  placeholder="Enter a name"
  type="text"
/>
```

## Palette states

`useThematicPalette?: boolean` defaults to `true`. With `useThematicPalette` enabled, the shared thematic palette takes precedence over `palette`; without a provider, the explicit/default palette still applies. Set `:use-thematic-palette="false"` to use a fixed explicit/default palette even when a thematic provider exists. The resolved palette follows changes to the thematic color reactively. Validation, disabled states and existing surface/text rules keep their normal precedence.

The field background is always `--surface-default`, independently of the neutral control palette, including hover, active, focus, disabled and loading. Field text stays neutral and becomes `--plt-neutral-text-disabled` while disabled or loading. The selected `palette` supplies the outline and embedded button fill through its matching `bg-default`, `bg-hover`, `bg-active`, `bg-focus` and `bg-disabled` tokens. Loading shares the disabled colors.

Hovering either the field or its button updates the shared accent. Focus within the control has a visible inset outline; pressing the control applies the active accent. State changes keep the field dimensions stable. The button is square at the effective input size, and text reserves room for it.

Button icons follow the palette's `text` token for the current state. An explicit `icon.palette` supplies the enabled icon states; disabled and loading use the input palette's disabled text. Validation keeps a semantic error outline while editing, including focus. The disabled/loading accent takes precedence while the control is blocked.

## Icon

The input button is configured with the `icon` prop — an object of
[UiIcon](../Icon/UiIcon.vue) props (no `UiIcon` inside a slot):

```html
<UiInput
  v-model="value"
  :button="{ type: 'button', ariaLabel: $t('user.password.show') }"
  :icon="{ icon: 'visibility' }"
  @btnClick="toggleVisibility"
/>

<UiInput
  v-model="value"
  :button="{ type: 'submit', ariaLabel: $t('action.add') }"
  :icon="{ icon: 'check', palette: 'green', scale: 0.8 }"
  @btnClick="submitHandler"
/>
```

- the button is rendered only when `icon` is set — without it the input has no button
- `icon.palette` defaults to the input palette, so a single palette is enough for the whole input — override it only when the icon has to differ
- `icon.state` selects the resting foreground; `icon.fixedState` preserves it during enabled hover/active/focus. Both follow the [UiIcon state contract](../Icon/readme.md). Disabled/loading uses the control palette's disabled foreground even for a fixed icon with its own palette
- `icon.rotateTurn` is passed to `UiIcon` as is
- `icon.scale` defaults to `0.8` and can be overridden explicitly; the loading icon uses the same effective scale
- the button label and type are set through `button` (`ariaLabel`, `type`) — an icon-only control always needs an accessible name

## Props

When the optional input button represents a key feature action, pass its stable semantic logger target as `button.actionLog`; `UiInput` forwards it to the native button as `data-action-log` without defining feature semantics itself.

For prop types please see [types.ts](./types.ts)

`type` accepts `text` (default), `password`, `email`, `tel`, `url` and `date`. The latter types preserve native browser input/autofill semantics. A date model is a calendar string in `YYYY-MM-DD` format or an empty string, never a timestamp. Browser-native editing and validation do not replace feature-owned shared-schema validation.

## Validation

Bind the optional `isValid` model when the parent needs the current validation
state. `error` has priority over the built-in `maxLength` error:

```html
<UiInput
  v-model="value"
  v-model:is-valid="isValid"
  :error="serverError"
  :max-length="100"
  label="Name"
/>
```

An effective error is rendered below the input and connected with
`aria-describedby`; it also sets `aria-invalid`, is announced when it appears
and updates `isValid`. The label is always rendered: it uses the
`.a11y_visible` utility unless `labelVisible` is enabled.

Use `autocomplete` to identify the autofill purpose (for example `username`,
`current-password` or `new-password`). Set `submitOnEnter` on the final field
when Enter should perform the enclosing form's native submit; otherwise Enter
emits the custom `enter` event.

Set `readonly` when a value must remain part of the form and available to browser autofill or password managers but must not be editable. Unlike `disabled`, a readonly input remains focusable and participates in form semantics.

Set `disabled` to block editing and the optional icon button. The muted palette accent and `not-allowed` cursor cover the whole control, including the native input area, wrapper and icon button; the field background stays neutral.

## Loading state

`isLoading` shows that a request started from the input (its button) is in
flight:

```html
<UiInput
  v-model="value"
  :button="{ type: 'submit', ariaLabel: 'Add' }"
  :icon="{ icon: 'check' }"
  :is-loading="isAdding"
/>
```

- the button icon is replaced with a spinning loader and the button is
  disabled — the loader is the only loading signal, so the prop is meant for an
  input whose button starts a request
- the input is blocked from interaction (`inert` takes it out of the tab order
  and the accessibility tree), the whole area shows the `wait` cursor and
  `aria-busy` marks it as updating
- neither the loader nor the block changes the input size, so the layout does
  not shift

## Exposed variables and methods

Be sure that you defined template ref for UiInput component:

```html
<UiInput ref="uiInputRef" />
```

```typescript
const uiInputRef = useTemplateRef("uiInputRef");
```

- `focus()` you can focus UiInput
- `blur()` you can blur UiInput

## Events

You can listen for different events on UiInput component

```html
<UiInput
  @btn-click=""
  @enter=""
  @cancel=""
  @emptyBackspace=""
/>
```

- `btnClick` (`@btn-click`) — the icon button is clicked
- `enter` — Enter is pressed in the input
- `cancel` — Escape is pressed in the input
- `emptyBackspace` — Backspace is pressed while the input is empty

The embedded icon button uses the palette's on-fill foreground, including white for saturated palettes, because it has a palette fill in every enabled state. Field text retains its neutral foreground. Disabled/loading icon colors use the control palette's disabled foreground even with explicit icon colors or fixed states.

Numeric inputs forward optional `min`, `max` and `step` to the native input. `size` controls input height with the project size scale; compact editor fields use the same height as adjacent buttons. Native input validation does not replace feature-level acceptance or filtering.
