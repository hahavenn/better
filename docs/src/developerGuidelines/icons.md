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
