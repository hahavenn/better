# EditableField ui component

Editable field component: renders text in a view mode (a heading or a paragraph) and switches to an inline textarea on double click / double tap

- [When to use](#when-to-use)
- [Usage](#usage)
- [Props](#props)
- [Slots](#slots)
- [Events](#events)
- [Models](#models)
- [Save confirmation](#save-confirmation)
- [Delete confirmation](#delete-confirmation)

## When to use

Use this component only for short fields — names, headings, brief descriptions. Do not use it for editing or writing whole texts: the click/focus animations and the typography capture on entering the edit mode can be heavy with a large amount of text. For large texts use [UiTextArea](../TextArea/UiTextArea.vue) directly.

## Usage

With the save confirmation dialog (default):

```html
<UiEditableField
  v-model:save-dialog-open="isSaveDialogOpen"
  :value="name"
  :entity-label="$t('myDomain.entities.name')"
  @save="(value) => onSaveName(value)"
/>
```

See [Save confirmation](#save-confirmation) — the dialog is closed by the parent.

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
  v-model:save-dialog-open="isSaveDialogOpen"
  :value="name"
  :entity-label="$t('myDomain.entities.name')"
  @save="(value) => onSaveName(value)"
>
  <h1>{{ name }}</h1>
</UiEditableField>
```

## Props

- `useThematicPalette?: boolean` — use the shared thematic palette for the editing textarea; view-mode content and confirmation dialogs retain their own styling (default: `true`). Without a thematic palette provider, the textarea keeps its ordinary neutral palette.
- `value: string | null` — current field value; not rendered by the component (the view mode is fully owned by the slot), used to initialize the edit mode and to detect unchanged edits
- `entityLabel: string` — localized label of the entity the field edits, used for the save confirmation texts
- `confirmSave?: boolean` — whether saving asks for confirmation via a dialog; when `false`, changes are saved immediately (Enter key, focusout with a changed value) and the confirmation dialog is not rendered (default: `true`)
- `offerDeleteOnEmpty?: boolean` — whether Backspace on an empty textarea offers deleting the entity via a confirmation dialog; confirming emits `delete` (default: `false`)
- `confirmDelete?: boolean` — whether the deletion offered on an empty field is confirmed by the field's own dialog; when `false` the field emits `delete` right away and the parent confirms the deletion itself, so the user is not asked twice (default: `true`, takes effect only with `offerDeleteOnEmpty`)
- `isLoading?: boolean` — loading state of the save confirmed in the save dialog: the loader is shown on its confirm button and the dialog cannot be closed while it is set (default: `false`)

## Slots

- `default` — view-mode content (e.g. `<h1>` / `<p>` with the value); the caller fully controls the tag and its styling. The slotted element is rendered directly inside the component root — there is no wrapper element, so the slot content does not affect layouts. Typography for the edit mode is captured from the slotted element

The slot is **required** and must contain **exactly one element**: the view mode renders nothing without it, and the component captures the typography from the first child of its root, so passing multiple elements breaks the typography capture (only the first element's styles are used).

## Events

- `save(value: string)` — emitted on save with the edited (trimmed) value; saving with an unchanged value just leaves the edit mode without emitting
- `delete` — emitted when the user asks to delete the entity behind an empty field (Backspace, see `offerDeleteOnEmpty`); the parent performs the actual deletion. With `confirmDelete` (default) it is emitted after the field's own dialog is confirmed, otherwise right away (see [Delete confirmation](#delete-confirmation))
- `editStart` — emitted when the edit mode starts (after the textarea is mounted, focused and fitted to its content); lets the parent react to the layout change the textarea causes

## Models

- `saveDialogOpen: boolean` — visibility of the save confirmation dialog, owned by the **parent** (see [Save confirmation](#save-confirmation)); defaults to `false`, so without a `v-model:save-dialog-open` binding the state is local and the dialog stays open after a confirmed save

## Save confirmation

The save confirmation dialog is controlled by the parent, so a slow save does not
leave the field showing stale data:

```html
<UiEditableField
  v-model:save-dialog-open="isSaveDialogOpen"
  :is-loading="isSaving"
  :value="name"
  :entity-label="$t('myDomain.entities.name')"
  @save="onSaveName"
/>
```

```typescript
const isSaveDialogOpen = shallowRef(false);
const isSaving = shallowRef(false);

async function onSaveName(value: string) {
  if (!isSaving.value) {
    isSaving.value = true;

    await myStore.update(value);

    isSaving.value = false;
  }

  // Always close the dialog, in every branch — the field stays in the edit
  // mode until it is closed
  isSaveDialogOpen.value = false;
}
```

The flow:

1. Focus leaves the field with a changed value → the field opens the dialog
   (`saveDialogOpen` becomes `true`)
2. The user confirms → the field emits `save` and keeps the dialog open,
   staying in the edit mode with the edited text (no flash of the old value)
3. The parent performs the save with `isLoading` set — the dialog shows the
   loader and cannot be closed
4. The parent closes `saveDialogOpen` → the field leaves the edit mode and
   renders the slot with the fresh value

Cancelling the dialog closes it and leaves the edit mode discarding the edits.
The save dialog is only rendered when `confirmSave` is not disabled; the
`save` emitted from the Enter key (or from a focusout with `confirmSave:
false`) is not confirmed and leaves the edit mode immediately.

## Delete confirmation

Deleting via Backspace on an empty field is opt-in through `offerDeleteOnEmpty`.
By default the field confirms it with its own dialog; pass `confirmDelete:
false` when the parent has its own confirmation dialog (e.g. one that knows the
entity and shows a loader) — otherwise the user confirms the same deletion
twice:

```html
<UiEditableField
  :confirm-delete="false"
  :offer-delete-on-empty="true"
  :value="value"
  :entity-label="$t('myDomain.entities.value')"
  @delete="requestDelete"
/>
```

The field then emits `delete` right away and keeps the edit mode until the
deletion is resolved, so a declined deletion still leaves the empty editable
field in place.
