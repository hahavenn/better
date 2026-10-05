# Icons

All icon files are located in [app/components/ui/Icon](https://github.com/hahavenn/better/tree/main/app/components/ui/Icon)

[[toc]]

## Size of icons

For single pattern when working with icons across project - size of `20px` is used for standard

## Add new icon

To add new icon you need to place vue component in [app/components/ui/Icon/icons](https://github.com/hahavenn/better/tree/main/app/components/ui/Icon/icons)

Your vue component should contain only html markup of added icon

> Please add icons, that contains only `fill` property. `Stroke` color type can leads to unexpected behavior

> You also can remove `fill=""` attribute from icon for better developer experience

Restart your server, if you have running one. For details - please read section about [scripts](#scripts)

## Scripts

[Please click here for more details](../scripts/generators/icons.md)

## Usage

Here listed different usage types

### Plain icon

To use only icon - you can simply use `UiIcon` with required prop `icon`, that represents generated `IconTypes`:

```html
<UiIcon
  :icon="'add'"
  :palette="palette"
  :rotateTurn="isEnterNewSubStepVisible ? -0.125 : 0"
/>
```

For whole list of props - please see source code of component [app/components/ui/Icon/UiIcon.vue](https://github.com/hahavenn/better/tree/main/app/components/ui/Icon/UiIcon.vue)

### Text with icon

Another component to work with icons -> [app/components/ui/Icon/UiIconText.vue](https://github.com/hahavenn/better/tree/main/app/components/ui/Icon/UiIconText.vue)

Reason to create - to sync styles of icon and text

Usage:

```html
<UiIconText :hoverEnable="true">
  <template #icon>
    <UiIcon :icon="'log_in'" />
  </template>
  <template #text>Log in</template>
</UiIconText>
```

For full list of props - also see source code of `UiIconText` component

### Icon in button

Buttons do not take an icon through a slot — the icon is configured with the
`icon` prop of [app/components/ui/Button/UiButton.vue](https://github.com/hahavenn/better/tree/main/app/components/ui/Button/UiButton.vue),
which accepts the props of `UiIcon` as an object (`UiIconProps` from
[app/components/ui/Icon/types.ts](https://github.com/hahavenn/better/tree/main/app/components/ui/Icon/types.ts)):

```html
<UiButton :icon="{ icon: 'add' }">
  {{ $t("action.create") }}
</UiButton>

<UiButton
  :icon="{ icon: 'delete', palette: 'red', rotateTurn: 0.25, scale: 0.8 }"
  :aria-label="$t('action.delete')"
  :square="true"
/>
```

The icon palette defaults to the button palette and can be overridden via
`icon.palette`; the text stays in the default slot.

While `isLoading` is set the button is disabled, shows the wait cursor and
replaces the icon with the spinning `progress_activity` loader (the text stays
visible) — see [Button readme](https://github.com/hahavenn/better/tree/main/app/components/ui/Button/readme.md)

### Icon in input

The button of [app/components/ui/Input/UiInput.vue](https://github.com/hahavenn/better/tree/main/app/components/ui/Input/UiInput.vue)
also takes its icon through the `icon` prop (`UiIconProps`), never through a
slot. The button is rendered only when `icon` is set:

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

The icon palette defaults to the input palette and can be overridden via
`icon.palette`; the button label and type stay in the `button` prop.

While `isLoading` is set the input is blocked from interaction and the button
is disabled and replaces the icon with the spinning `progress_activity` loader
— see [Input readme](https://github.com/hahavenn/better/tree/main/app/components/ui/Input/readme.md)

