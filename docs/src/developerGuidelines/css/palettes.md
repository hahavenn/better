# Palettes

Color palettes provide consistent colors for component borders, backgrounds, text and icons across interaction states. They are defined in [`app/assets/colors/palettes.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/palettes.css).

## Token format

Palette variables follow the `--plt-<palette>-<role>-<state>` format. For example, `--plt-neutral-bg-hover` is the neutral background used on hover.

- Palettes: `red`, `vermilion`, `orange`, `amber`, `yellow`, `chartreuse`, `green`, `lime`, `cyan`, `azure`, `blue`, `indigo`, `violet`, `magenta`, `neutral`.
- Roles: `border`, `bg`, `text`, `icon`.
- States: `default`, `hover`, `active`, `focus`, `disabled`.

Icon tokens currently expose the `default` state and reference the corresponding `text-default` token. Disabled palette tokens reference the shared neutral `--plt-disabled-bg`, `--plt-disabled-border` and `--plt-disabled-text` values.

## Themes

Each palette defines its dark values inside `@media (prefers-color-scheme: dark)`. Components should consume the same token in both themes and must not select theme-specific colors themselves.

## Usage

Use palette tokens instead of hardcoded colors in components. See the [palette generator documentation](../../scripts/generators/palettes.md) for the generated TypeScript palette type, palette list and default palette.

The `.vscode/css_palettes.code-snippets` snippet expands `--plt-palette-role-state`, whose three variable parts can then be replaced with the required palette, role and state.
