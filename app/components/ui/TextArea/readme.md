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
  :dynamic="true"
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

## Events

You can listen for different events on UiTextArea component

```html
<UiTextArea
  @save=""
  @cancel=""
  @focusin=""
  @focusout=""
  @blur=""
/>
```

- `save` - when user clicks the 'enter' key
- `cancel` - when user clicks the 'esc' key
- `focusin` - when the textarea receives focus
- `focusout` - when the focus leaves the textarea (bubbles, unlike `blur`)
- `blur` - when the textarea loses focus
