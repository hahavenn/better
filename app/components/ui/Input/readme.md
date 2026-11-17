# Input ui component

Input component for ui

- [Usage](#usage)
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

Set `disabled` to block editing and the optional icon button. The disabled palette and `not-allowed` cursor cover the whole control, including the native input area, wrapper and icon button.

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
