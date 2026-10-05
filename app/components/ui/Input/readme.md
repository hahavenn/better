# Input ui component

Input component for ui

- [Usage](#usage)
- [Icon](#icon)
- [Props](#props)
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
  :autocapitalize=""
  :autocomplete=""
  :label=""
  :placeholder=""
  :type=""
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

- the button is rendered only when `icon` is set — without it the input has no
  button
- `icon.palette` defaults to the input palette, so a single palette is enough
  for the whole input — override it only when the icon has to differ
- `icon.rotateTurn` and `icon.scale` are passed to `UiIcon` as is
- the button label and type are set through `button` (`ariaLabel`, `type`) —
  an icon-only control always needs an accessible name

## Props

For prop types please see [types.ts](./types.ts)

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
  @submit=""
  @cancel=""
  @emptyBackspace=""
/>
```

- `submit` - when user click 'enter' key or button
- `cancel` - when user click 'esc' button
- `emptyBackspace` - when user click 'backspace' key while the input is empty

## Todo

> `<textarea>` doesn't implemented yet
