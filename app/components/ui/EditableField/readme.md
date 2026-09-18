# EditableField ui component

Editable field component: renders text in a view mode (a heading or a paragraph) and switches to an inline textarea on double click / double tap

- [When to use](#when-to-use)
- [Usage](#usage)
- [Props](#props)
- [Slots](#slots)
- [Events](#events)

## When to use

Use this component only for short fields — names, headings, brief descriptions. Do not use it for editing or writing whole texts: the click/focus animations and the typography capture on entering the edit mode can be heavy with a large amount of text. For large texts use [UiTextArea](../TextArea/UiTextArea.vue) directly.

## Usage

With the save confirmation dialog (default):

```html
<UiEditableField
  :value="name"
  :entity-label="$t('myDomain.entities.name')"
  @save="(value) => onSaveName(value)"
/>
```

With the save confirmation dialog disabled (changes are saved immediately):

```html
<UiEditableField
  :value="name"
  :entity-label="$t('myDomain.entities.name')"
  :confirm-save="false"
  @save="(value) => onSaveName(value)"
/>
```

With a custom view-mode element passed via the default slot (e.g. a heading):

```html
<UiEditableField
  :value="name"
  :entity-label="$t('myDomain.entities.name')"
  @save="(value) => onSaveName(value)"
>
  <h1>{{ name }}</h1>
</UiEditableField>
```

## Props

- `value: string | null` — current field value; not rendered by the component (the view mode is fully owned by the slot), used to initialize the edit mode and to detect unchanged edits
- `entityLabel: string` — localized label of the entity the field edits, used for the save confirmation texts
- `confirmSave?: boolean` — whether saving asks for confirmation via a dialog; when `false`, changes are saved immediately (Enter key, focusout with a changed value) and the confirmation dialog is not rendered (default: `true`)

## Slots

- `default` — view-mode content (e.g. `<h1>` / `<p>` with the value); the caller fully controls the tag and its styling. The slotted element is rendered directly inside the component root — there is no wrapper element, so the slot content does not affect layouts. Typography for the edit mode is captured from the slotted element

The slot is **required** and must contain **exactly one element**: the view mode renders nothing without it, and the component captures the typography from the first child of its root, so passing multiple elements breaks the typography capture (only the first element's styles are used).

## Events

- `save(value: string)` — emitted on save with the edited (trimmed) value; saving with an unchanged value just leaves the edit mode without emitting
