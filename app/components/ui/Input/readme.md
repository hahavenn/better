# Input ui component

Input component for ui

- [Usage](#usage)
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
  :buttonType=""
  :icon=""
  :label=""
  :placeholder=""
  :type=""
/>
```

## Props

For prop types please see [types.ts](./types.ts)

## Loading state

`isLoading` shows that a request started from the input (its button) is in
flight:

```html
<UiInput
  v-model="value"
  :button="{ type: 'submit', ariaLabel: 'Add' }"
  :is-loading="isAdding"
/>
```

- a moving gradient outline is painted along the input contour — the same
  outline as `UiContainer` uses (see
  [app/assets/loading/index.css](https://github.com/hahavenn/better/tree/main/app/assets/loading/index.css)),
  with a random color pair; the layout does not shift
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
