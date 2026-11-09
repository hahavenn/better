# Sizes

The shared size scale is defined in [`app/assets/sizes/index.css`](https://github.com/hahavenn/better/blob/main/app/assets/sizes/index.css). Every `--s-<n>` token uses `rem`; its pixel equivalent is recorded in the adjacent source comment.

<<< ../../../../app/assets/sizes/index.css

Use these tokens for spacing and dimensions instead of repeating equivalent literal values. The size generator creates the corresponding TypeScript union and VS Code snippets; see the [size generator documentation](../../scripts/generators/sizes.md).

## Related tokens

The sizes entry point also imports:

- [`outline.css`](https://github.com/hahavenn/better/blob/main/app/assets/sizes/outline.css), which defines `--outline-1`.
- [`borderRadius.css`](https://github.com/hahavenn/better/blob/main/app/assets/sizes/borderRadius.css), which defines `--br-1`, `--br-2` and `--br-3`.

Use the semantic outline and border-radius tokens rather than reconstructing their values from the underlying size scale. Matching snippets are available in `.vscode/css_outline.code-snippets` and `.vscode/css_border_radius.code-snippets`.

## Breakpoints

| Breakpoint | Range            | Media-query boundary |
| ---------- | ---------------- | -------------------- |
| mobile     | below 768px      | below `48rem`        |
| tablet     | 768–1279px       | from `48rem`         |
| desktop    | 1280px and above | from `80rem`         |

The project does not enforce mobile-first or desktop-first styling, but a component must use the shared `48rem` and `80rem` boundaries consistently. The `b_tablet` and `b_desktop` snippets in `.vscode/breakpoints.code-snippets` insert these values.
