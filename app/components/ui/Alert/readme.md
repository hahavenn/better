# UiAlert

Persistent inline information block with the same semantic variants as toast notifications.

Alert content and its nested elements inherit the shared `text_small` font size and semantic palette text color. Slotted elements with their own typography or colors may override them.

Every alert surface has a permanent 2px border (`--s-2`) using its semantic palette's `border-focus` token, including block and link modes. This color applies at rest, on hover, while pressed and during keyboard focus. The default background remains `bg-default`; links use `bg-hover` and `bg-active` during interaction and receive an additional outline on keyboard focus.

Success uses `green`, info `cyan`, warning `amber` and error `red`, matching toast notifications.

## Usage

```html
<UiAlert type="warning">
  Save the new username before leaving this page.
</UiAlert>

<UiAlert to="/settings/account"> Open account settings </UiAlert>

<UiAlert href="https://example.com/help"> Read the external help page </UiAlert>
```

## Props

- `type?: "success" | "info" | "warning" | "error"` — controls the palette, icon and live-region semantics; defaults to `info`
- `to?: RouteLocationRaw` — makes the complete alert an internal `NuxtLink`
- `href?: string` — makes the complete alert an external anchor

`to` and `href` are mutually exclusive. Without either prop, the alert is a non-interactive block. In block mode the default slot may contain arbitrary content, including links. A whole-alert link must not contain nested links, buttons or other interactive elements.

## Slots

- `default` — arbitrary alert content

## Accessibility

- `error` uses `role="alert"`
- `success`, `info` and `warning` use `role="status"`
- Link modes render a native link across the complete visual surface and retain a visible keyboard focus indicator
