# UiTag

Use a tag to label an item with a short, localized state or category. It is display-only and does not receive focus. Keep the words meaningful independently of the palette.

```vue
<UiTag
  high-contrast-on-dark
  :label="t('error')"
  palette="red"
/>
```

The [props](./types.ts) require a string `label`. The optional `palette` defaults to `neutral`. Set `high-contrast-on-dark` to use a brighter background on dark surfaces. It defaults to false. The optional `icon` accepts a [UiIcon name](../Icon/types.ts). With an icon, `icon-only` hides the visible text while preserving the accessible label and tooltip. It defaults to false and has no effect without an icon.

Labels stay on one line. Allow wrapping between tags or select compact mode for constrained layouts.
