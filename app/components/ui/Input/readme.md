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

- a moving gradient outline is painted along the input contour — the same
  outline as `UiContainer` uses (see
  [app/assets/loading/index.css](https://github.com/hahavenn/better/tree/main/app/assets/loading/index.css)),
  with a random color pair re-picked on every load; the layout does not shift
- the outline is held for at least `LOADING_MIN_DURATION` (150 ms, see
  [app/constants/loading/minDuration.ts](https://github.com/hahavenn/better/tree/main/app/constants/loading/minDuration.ts))
  once the loading stops, so a request that resolves instantly still produces
  a visible outline instead of a one-frame flicker. Only the outline (with its
  `wait` cursor and `aria-busy`) is held: the `inert` block, the disabled
  button and the spinner follow the raw `isLoading` and stop right away
- the input is blocked from interaction (`inert` takes it out of the tab order
  and the accessibility tree), the whole area shows the `wait` cursor and
  `aria-busy` marks it as updating
- the button icon is replaced with a spinning loader and the button is
  disabled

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
