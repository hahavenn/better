# Palettes

Color palettes provide consistent colors for component borders, backgrounds, text and icons across interaction states. They are defined in [`app/assets/colors/palettes.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/palettes.css).

## Token format

Palette variables follow the `--plt-<palette>-<role>-<state>` format. For example, `--plt-neutral-bg-hover` is the neutral background used on hover.

- Palettes: the CSS source and its generated palette list define the complete catalog. Existing soft colors are followed by `rose`, `peach`, `lavender`, `mint`, then the saturated group: `forest`, `raspberry`, `terracotta`, `emerald`, `teal`, `cobalt`, `plum`, `ruby`, `burntOrange`, `mustard`, `olive`, `ocean`, `fuchsia`, `burgundy`, `aubergine`. CSS declaration order determines settings-picker order; keep `forest` with the saturated colors.
- Roles: `border`, `bg`, `text`, `surface-text`, `icon`. Saturated palettes additionally provide `border-on-fill-hover` for a contrasting checkbox hover border.
- States: `default`, `hover`, `active`, `focus`, `disabled`.

Icon tokens expose the `default` state and reference the corresponding on-fill `text-default` token. Standalone `UiIcon` and `UiIconText` use `surface-text-<state>`; `UiIcon` accepts `onFill` for content rendered on its palette fill. Owning controls choose the context from their actual background. `fixedState` preserves the foreground state during enabled interactions, while the fill/surface context still follows the background. Owning controls still override fixed icons with their own disabled foreground while disabled/loading. See the [icon contract](https://github.com/hahavenn/better/blob/main/app/components/ui/Icon/readme.md). Disabled palette tokens reference the shared neutral `--plt-disabled-bg`, `--plt-disabled-border` and `--plt-disabled-text` values.

## Default borders and fills

Every palette's `border-default` token references its own `bg-default` token in both themes. Treat `bg-default` as the source of the default accent color: changing it also updates default borders. Buttons use it for their solid fill and use `border-default` for the matching outline; input, textarea and select outlines resolve to the same color for the same palette. Checkboxes and other consumers of `border-default` share this color too.

This equality applies only to `default`. Hover, active, focus and disabled tokens retain their separate definitions. Neutral follows the same rule; its gray default fill and border differ from the shared surface background, keeping default outlines visible without making button borders differ from their fills.

## Foregrounds on fills and surfaces

`text-<state>` is the foreground on the palette's matching `bg-<state>` fill; `surface-text-<state>` is the foreground on an ordinary field, panel or page surface. Existing non-forest palettes alias surface foregrounds to their original text colors, preserving their appearance. Saturated palettes use white on their fills. In light mode, their surface foreground matches the corresponding fill; in dark mode, it uses a lighter shade of the same hue. Every new palette and the reworked forest have at least 4.5:1 foreground contrast in enabled states on their intended fills and shared field/container surfaces. Disabled states use their muted foregrounds.

Both contexts are authored in CSS, including `prefers-color-scheme: dark` overrides. Components do not inspect color values, measure contrast at runtime or branch on palette names. Adding palettes does not require changes to per-component color catalogs.

Ordinary buttons and link buttons use surface foregrounds while their resting background is transparent; filled hover, active and keyboard-focus states use on-fill foregrounds. The navigation trigger also uses surface foregrounds on its white resting surface in light mode. Input icon buttons always have palette fills. Select captions, arrows, inherited leading icons and unhighlighted options use surface foregrounds; highlighted options and interactive-background triggers use on-fill foregrounds while filled. A select's listbox keeps its own surface foregrounds even when the trigger is filled. Checkbox labels use surface foregrounds except during a full-row hover fill; checkmarks follow the box's actual fill, including transparent checked boxes. On hover, white-foreground palettes give the checkbox square a white border through `border-on-fill-hover`; other palettes fall back to `border-hover`.

## Green and forest

`green` keeps its muted colors. `forest` is part of the saturated group and pairs a deeper grassy-green fill with white text/icons in both themes. Transparent forest controls use the green fill color in light mode and a lighter green in dark mode. Success alerts/toasts continue to use `green`; solid progress fills use `forest`, and the success status token references its surface foreground. Ordinary `UiConfirmDialog` confirmations and the username/password Save buttons in Account settings explicitly use `green`, independently of the application theme color.

## Thematic color

`UiButton`, `UiLinkButton`, `UiInput`, `UiTextArea`, `UiCheckbox`, `UiSelect`, `UiDropdown`, `UiTutorial`, `UiDivider` and `UiCustomScroll` support an explicit `useThematicPalette` prop, defaulting to `true`. The shared reactive resolver prefers the common application color before `palette` when `useThematicPalette` is omitted or true; false and hosts without a provider keep the ordinary palette behavior. The resolved palette colors each component's normal accents; fields/listboxes/panels retain their shared surface backgrounds. Inputs and textareas retain neutral text, while select values/placeholders and option captions follow the resolved palette's surface or on-fill foreground states. Custom scrollbar thumbs use `border-active`. Dropdown uses the palette for its `border-default` outline and internal scrollbar, without propagating to the trigger/content, and retains its surface-colored border without an effective palette. Explicit icon palettes still control enabled icon foregrounds. Disabled/loading uses the effective control palette, preserving blocked-state presentation.

The `themePalette` preference is saved in the database and selected under Settings → Application → Theme color. Neutral is the default for existing/new accounts and guests. A specific palette stays selected across reloads; `random` chooses from the generated list with neutral excluded and red included. Only the preference is persisted: the resolved random color lasts for one document, survives navigation and hydrates from the server value. A reload draws again and may repeat. Fixed-palette exceptions require an explicit `:use-thematic-palette="false"`; headers, dropdowns and confirmation controls do not gain an implicit exemption. See the [button contract](https://github.com/hahavenn/better/blob/main/app/components/ui/Button/readme.md#thematic-color) and [state ownership](../frontend/state.md#thematic-color).

The reusable `UiPaletteGrid` renders fixed palette choices in settings and Notes. Translated names live in the shared `color.palettes` catalogs; feature-specific modes such as Random and Theme color remain with their consumers. Notes use a fixed stored palette or inherit the current application color with `palette: null`; a card supplies that effective palette to its ordinary controls without changing account preferences. The header uses the palette fill and on-fill foregrounds, while the content retains the shared surface.

## Surface backgrounds

`app/assets/colors/surfaces.css` defines `--surface-default`: white in the light theme and `#121212` in the dark theme. Use it for field, listbox, dialog and panel backgrounds. Keep `--plt-neutral-bg-<state>` for interactive neutral control fills and state accents. Changing neutral control colors must not recolor the surfaces behind them. The outer application canvas uses `--surface-page`: `#f0f0f0` in light mode and the unchanged `#121212` in dark mode. `UiContainer` and the application header always use `--ui-container-bg`: white in light mode and the unchanged `#272727` in dark mode.

Neutral provides a soft gray control accent. Its fills get darker from default through hover to active in the light theme, and lighter in the dark theme. Enabled text and icons keep the same color across these states. Focus retains a strong neutral `border-focus`; disabled and loading controls retain their shared muted colors.

## Themes

Each palette defines its dark values inside `@media (prefers-color-scheme: dark)`. Components should consume the same token in both themes and must not select theme-specific colors themselves.

## Usage

Use palette tokens instead of hardcoded colors in components. See the [palette generator documentation](../../scripts/generators/palettes.md) for the generated TypeScript palette type, palette list and default palette.
