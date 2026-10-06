# Status colors

Semantic status tokens communicate validation and operation outcomes independently of component palettes. They are defined in [`app/assets/colors/status.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/status.css).

<<< ../../../../app/assets/colors/status.css

- `--status-error` indicates an error or invalid state.
- `--status-warning` indicates a warning that needs attention.
- `--status-success` indicates a successful result.

Dark values are selected automatically through `prefers-color-scheme`. Use the semantic token matching the meaning of the state; do not substitute a palette color or hardcode a theme-specific value.

VS Code snippets for these tokens are defined in `.vscode/css_status_colors.code-snippets`.
