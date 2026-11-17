# Button UI components

`UiButton` renders a native button for actions. `UiLinkButton` renders a native Nuxt link with the same dimensions, palette states and content layout for navigation. Text content comes through the default slot and the icon is configured with the `icon` prop.

Without an explicit `size`, both controls use `--s-13` below `48rem` and `--s-16` from `48rem`; the responsive choice is made by CSS and is safe during SSR hydration. An explicit `size` or an injected `UiButtonSizeKey` applies at every breakpoint. The default icon scale follows the effective button size proportionally, with `--s-16` normalized to scale `1`.

Both controls center their content by default. Set `content-align="left"` to align the icon and slot content to the left, including when the content fills the control's width. Alignment applies from the initial render; omitting the prop or setting `content-align="center"` keeps content centered.

Keyboard focus uses an inset `--outline-1` outline so the complete focus indicator remains visible when a control is rendered inside a container that clips overflow.

- [Usage](#usage)
- [Icon](#icon)
- [Loading state](#loading-state)
- [Link button](#link-button)
- [Props](#props)
- [Exposed variables and methods](#exposed-variables-and-methods)

## Usage

```html
<UiButton @click="handler"> {{ $t("action.create") }} </UiButton>
```

## Icon

The icon is passed as an object of [UiIcon](../Icon/UiIcon.vue) props, so the
icon is fully managed from the button — no `UiIcon` inside the slot:

```html
<UiButton
  :icon="{ icon: 'add' }"
  @click="handler"
>
  {{ $t("action.create") }}
</UiButton>

<UiButton
  :icon="{ icon: 'delete', palette: 'red' }"
  :aria-label="$t('action.delete')"
  :square="true"
  @click="handler"
/>
```

- the icon is rendered before the slot content, with the same `gap` as the content itself
- `icon.palette` defaults to the control palette, so a single palette is enough for the whole control — override it only when the icon has to differ
- `icon.rotateTurn` is passed to `UiIcon` as is
- when `icon.scale` is omitted, the icon scale follows the effective button size proportionally (`--s-16` gives `1`); an explicit `icon.scale` overrides this default (e.g. for a rotating `add` icon that turns into a cross)
- when the slot is empty the control becomes icon-only — pair it with `square` and an accessible name (`aria-label`)

## Loading state

`isLoading` shows the spinning `progress_activity` icon and blocks the button:

```html
<UiButton
  :is-loading="isCreating"
  :icon="{ icon: 'add' }"
  @click="handler"
>
  {{ $t("action.create") }}
</UiButton>
```

- the slot content stays in place, the loader replaces the `icon` (or is shown before the text when `icon` is not set)
- the button gets the native `disabled` attribute (so clicks are blocked) and the `wait` cursor
- the state is exposed to assistive techs via `aria-busy`
- the rotation is disabled for users with `prefers-reduced-motion: reduce`

The `disabled` prop applies the disabled palette to the button background, border, text and icon. This also applies while `isLoading` disables the native button.

## Link button

Use `UiLinkButton` for navigation that must look like a button. It requires `to`, supports the shared visual props from [types.ts](./types.ts), and keeps native link semantics.

```html
<UiLinkButton
  :icon="{ icon: 'account_circle' }"
  :to="$localePath(PATHS.PROFILE)"
>
  {{ profileLinkLabel }}
</UiLinkButton>
```

Do not wrap `UiButton` in `NuxtLink`: nesting a button inside a link creates invalid interactive markup.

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
