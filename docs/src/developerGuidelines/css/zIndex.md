# z-index

The shared stacking order is defined in [`app/assets/main.css`](https://github.com/hahavenn/better/blob/main/app/assets/main.css):

| Token        | Value | Layer                             |
| ------------ | ----- | --------------------------------- |
| `--z-header` | `1`   | Application header                |
| `--z-dialog` | `2`   | Modal dialogs and overlays        |
| `--z-toast`  | `3`   | Toast notifications above dialogs |

Use these tokens instead of numeric `z-index` values. When a new global overlay layer is required, extend this scale in `main.css` and document its position relative to the existing layers. A matching snippet is available in `.vscode/css_z_index.code-snippets`.
