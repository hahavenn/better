# Palettes

Color palettes provide consistent colors for component borders, backgrounds, text and icons across interaction states. They are defined in [`app/assets/colors/palettes.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/palettes.css).

## Token format

Palette variables follow the `--plt-<palette>-<role>-<state>` format. For example, `--plt-neutral-bg-hover` is the neutral background used on hover.

- Palettes: `red`, `vermilion`, `orange`, `amber`, `yellow`, `chartreuse`, `green`, `forest`, `lime`, `cyan`, `azure`, `blue`, `indigo`, `violet`, `magenta`, `neutral`.
- Roles: `border`, `bg`, `text`, `icon`.
- States: `default`, `hover`, `active`, `focus`, `disabled`.

Icon tokens currently expose the `default` state and reference the corresponding `text-default` token. `UiIcon` resolves its `state` through the matching `text-<state>` token; `fixedState` preserves that foreground during enabled interactions. Owning controls still override fixed icons with their own disabled foreground while disabled/loading. See the [icon contract](https://github.com/hahavenn/better/blob/main/app/components/ui/Icon/readme.md). Disabled palette tokens reference the shared neutral `--plt-disabled-bg`, `--plt-disabled-border` and `--plt-disabled-text` values.

## Default borders and fills

Every palette's `border-default` token references its own `bg-default` token in both themes. Treat `bg-default` as the source of the default accent color: changing it also updates default borders. Buttons use it for their solid fill and use `border-default` for the matching outline; input, textarea and select outlines resolve to the same color for the same palette. Checkboxes and other consumers of `border-default` share this color too.

This equality applies only to `default`. Hover, active, focus and disabled tokens retain their separate definitions. Neutral follows the same rule; its gray default fill and border differ from the shared surface background, keeping default outlines visible without making button borders differ from their fills.

## Green and forest

`green` keeps its muted colors. `forest` provides a more saturated grassy green accent, with darker text in the light theme and pale text in the dark theme. It follows the same default border/fill equality, uses a stronger focus border and mutes disabled/loading states through the shared neutral tokens. Success alerts/toasts use `green`; solid progress fills use `forest`, and the success status token references its foreground. Ordinary `UiConfirmDialog` confirmations and the username/password Save buttons in Account settings explicitly use `green`, independently of the application theme color.

## Thematic color

`UiButton`, `UiLinkButton`, `UiInput`, `UiTextArea`, `UiCheckbox`, `UiSelect`, `UiDropdown`, `UiDivider` and `UiCustomScroll` support an explicit `useThematicPalette` prop, defaulting to `true`. The shared reactive resolver prefers the common application color before `palette` when `useThematicPalette` is omitted or true; false and hosts without a provider keep the ordinary palette behavior. The resolved palette colors each component's normal accents; fields/listboxes/panels retain their shared surface backgrounds. Inputs and textareas retain neutral text, while select values/placeholders and option captions follow the resolved palette's text states. Custom scrollbar thumbs use `border-active`. Dropdown uses the palette for its `border-focus` outline and internal scrollbar, without propagating to the trigger/content, and retains its surface-colored border without an effective palette. Explicit icon palettes still control enabled icon foregrounds. Disabled/loading uses the effective control palette, preserving blocked-state presentation.

The `themePalette` preference is saved in the database and selected under Settings → Application → Theme color. Neutral is the default for existing/new accounts and guests. A specific palette stays selected across reloads; `random` chooses from the generated list with neutral excluded and red included. Only the preference is persisted: the resolved random color lasts for one document, survives navigation and hydrates from the server value. A reload draws again and may repeat. Fixed-palette exceptions require an explicit `:use-thematic-palette="false"`; headers, dropdowns and confirmation controls do not gain an implicit exemption. See the [button contract](https://github.com/hahavenn/better/blob/main/app/components/ui/Button/readme.md#thematic-color) and [state ownership](../frontend/state.md#thematic-color).

## Surface backgrounds

`app/assets/colors/surfaces.css` defines `--surface-default`: white in the light theme and `#121212` in the dark theme. Use it for field, listbox, dialog and panel backgrounds. Keep `--plt-neutral-bg-<state>` for interactive neutral control fills and state accents. Changing neutral control colors must not recolor the surfaces behind them. The outer application canvas uses `--surface-page`: `#f0f0f0` in light mode and the unchanged `#121212` in dark mode. `UiContainer` and the application header always use `--ui-container-bg`: white in light mode and the unchanged `#272727` in dark mode.

Neutral provides a soft gray control accent. Its fills get darker from default through hover to active in the light theme, and lighter in the dark theme. Enabled text and icons keep the same color across these states. Focus retains a strong neutral `border-focus`; disabled and loading controls retain their shared muted colors.

The `.vscode/css_surfaces.code-snippets` catalog expands `--surface-default` and `--surface-page`.

## Themes

Each palette defines its dark values inside `@media (prefers-color-scheme: dark)`. Components should consume the same token in both themes and must not select theme-specific colors themselves.

## Usage

Use palette tokens instead of hardcoded colors in components. See the [palette generator documentation](../../scripts/generators/palettes.md) for the generated TypeScript palette type, palette list and default palette.

The `.vscode/css_palettes.code-snippets` snippet expands `--plt-palette-role-state`, whose three variable parts can then be replaced with the required palette, role and state.
