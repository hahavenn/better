# Status colors

Semantic status tokens communicate validation and operation outcomes using the shared red, amber and forest palettes. They are defined in [`app/assets/colors/status.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/status.css).

<<< ../../../../app/assets/colors/status.css

- `--status-error` indicates an error or invalid state and references `--plt-red-text-default`.
- `--status-warning` indicates a warning that needs attention and references `--plt-amber-text-default`.
- `--status-success` indicates a successful result and references `--plt-forest-text-default`.

The foreground `text-default` tokens support status text as well as validation outlines and status fills. Light/dark values follow the referenced palettes automatically through `prefers-color-scheme`. Consumers should use the semantic token matching the meaning of the state, keeping the palette mapping centralized here.

VS Code snippets for these tokens are defined in `.vscode/css_status_colors.code-snippets`.
