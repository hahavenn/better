# Button ui component

Base button of the ui kit: text content comes through the default slot, the icon
is configured with the `icon` prop

- [Usage](#usage)
- [Icon](#icon)
- [Loading state](#loading-state)
- [Props](#props)
- [Exposed variables and methods](#exposed-variables-and-methods)

## Usage

```html
<UiButton @click="handler">
  {{ $t("action.create") }}
</UiButton>
```

## Icon

The icon is passed as an object of [UiIcon](../Icon/UiIcon.vue) props, so the
icon is fully managed from the button — no `UiIcon` inside the slot:

```html
<UiButton :icon="{ icon: 'add' }" @click="handler">
  {{ $t("action.create") }}
</UiButton>

<UiButton
  :icon="{ icon: 'delete', palette: 'red' }"
  :aria-label="$t('action.delete')"
  :square="true"
  @click="handler"
/>
```

- the icon is rendered before the slot content, with the same `gap` as the
  content itself
- `icon.palette` defaults to the button palette, so a single palette is enough
  for the whole button — override it only when the icon has to differ
- `icon.rotateTurn` and `icon.scale` are passed to `UiIcon` as is (e.g. a
  rotating `add` icon that turns into a cross)
- when the slot is empty the button becomes icon-only — pair it with `square`
  and an accessible name (`aria-label`)

## Loading state

`isLoading` shows the spinning `progress_activity` icon and blocks the button:

```html
<UiButton :is-loading="isCreating" :icon="{ icon: 'add' }" @click="handler">
  {{ $t("action.create") }}
</UiButton>
```

- the slot content stays in place, the loader replaces the `icon` (or is shown
  before the text when `icon` is not set)
- the button gets the native `disabled` attribute (so clicks are blocked) and
  the `wait` cursor
- the state is exposed to assistive techs via `aria-busy`
- the rotation is disabled for users with `prefers-reduced-motion: reduce`

## Props

For prop types please see [types.ts](./types.ts)

## Exposed variables and methods

Be sure that you defined template ref for UiButton component:

```html
<UiButton ref="uiButtonRef" />
```

```typescript
const uiButtonRef = useTemplateRef("uiButtonRef");
```

- `focus()` you can focus UiButton
- `blur()` you can blur UiButton
