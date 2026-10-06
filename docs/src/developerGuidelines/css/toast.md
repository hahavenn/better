# Toast colors

Toast notification backgrounds are defined in [`app/assets/colors/toast.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/toast.css).

<<< ../../../../app/assets/colors/toast.css

The available tokens are `--toast-success-bg`, `--toast-info-bg`, `--toast-warning-bg` and `--toast-error-bg`. `UiToast` selects one according to its toast type. A matching snippet is available in `.vscode/css_toast_colors.code-snippets`.

These solid backgrounds are specific to toast cards and are separate from the semantic `--status-*` colors used for inline states and validation. Dark values are selected automatically through `prefers-color-scheme`.
