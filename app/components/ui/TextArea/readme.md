# TextArea ui component

Textarea component for ui

- [Usage](#usage)
- [Props](#props)
- [Exposed variables and methods](#exposed-variables-and-methods)
- [Events](#events)

## Usage

The textarea starts at a minimum height of two `size` units and can be resized vertically by the user:

```html
<UiTextArea
  v-model="textareaValue"
  label="Description"
/>
```

You can customize its base size:

```html
<UiTextArea
  v-model="textareaValue"
  :size="'--s-16'"
/>
```

## Props

`maxLength` is forwarded to the native textarea as `maxlength` and prevents input beyond the configured character limit.

`rows` controls the native number of visible text rows and defaults to `2`.

For prop types please see [types.ts](./types.ts)

`saveOnEnter` defaults to `true`: Enter emits `save`, while Shift+Enter inserts a line break. Set `:save-on-enter="false"` for ordinary multiline entry, where Enter inserts a line break and does not emit `save`.

`error?: string | null` displays an external validation message, marks the textarea invalid and associates the message through `aria-describedby`. It also enables the error highlight; `null` or omission clears the external error.

Set `disabled` to block editing. The disabled palette and `not-allowed` cursor cover both the wrapper and the native textarea area.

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

- `save` - when Enter is pressed and `saveOnEnter` is true; Shift+Enter inserts a line break
- `cancel` - when Escape is pressed
- `focusin` - when the textarea receives focus
- `focusout` - when the focus leaves the textarea (bubbles, unlike `blur`)
- `blur` - when the textarea loses focus
- `deleteRequest` (`@delete-request`) - when Backspace is pressed while the
  textarea is empty

## Height

The minimum height is two `size` units. The component does not fit its height to the content; the user can resize it vertically when more room is needed.
