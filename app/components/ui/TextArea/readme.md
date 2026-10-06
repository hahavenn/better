# TextArea ui component

Textarea component for ui

- [Usage](#usage)
- [Props](#props)
- [Exposed variables and methods](#exposed-variables-and-methods)
- [Events](#events)

## Usage

You can use the textarea with a dynamic height fitting the content:

```html
<UiTextArea
  v-model="textareaValue"
  dynamic
  label="Description"
/>
```

Or you can use the textarea with a fixed height:

```html
<UiTextArea
  v-model="textareaValue"
  :size="'--s-16'"
/>
```

## Props

`maxLength` is forwarded to the native textarea as `maxlength` and prevents input beyond the configured character limit.

For prop types please see [types.ts](./types.ts)

## Exposed variables and methods

Be sure that you defined template ref for UiTextArea component:

```html
<UiTextArea ref="uiTextAreaRef" />
```

```typescript
const uiTextAreaRef = useTemplateRef("uiTextAreaRef");
```

- `focus()` you can focus UiTextArea
- `blur()` you can blur UiTextArea

`focus(options?)` accepts native `FocusOptions`, including
`{ preventScroll: true }`.

## Events

You can listen for different events on UiTextArea component

```html
<UiTextArea
  @save=""
  @cancel=""
  @focusin=""
  @focusout=""
  @blur=""
  @delete-request=""
/>
```

- `save` - when Enter is pressed; Shift+Enter inserts a line break
- `cancel` - when Escape is pressed
- `focusin` - when the textarea receives focus
- `focusout` - when the focus leaves the textarea (bubbles, unlike `blur`)
- `blur` - when the textarea loses focus
- `deleteRequest` (`@delete-request`) - when Backspace is pressed while the
  textarea is empty

## Dynamic height

With `dynamic`, the textarea fits its content down to the `size` minimum. It
recalculates after model and viewport-width changes. Once the user resizes it
manually, automatic fitting stops for that edit session and overflow scrolls.
