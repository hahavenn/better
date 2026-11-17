# Toast colors

Toast notification backgrounds are defined in [`app/assets/colors/toast.css`](https://github.com/hahavenn/better/blob/main/app/assets/colors/toast.css).

<<< ../../../../app/assets/colors/toast.css

The available tokens are `--toast-success-bg`, `--toast-info-bg`, `--toast-warning-bg` and `--toast-error-bg`. `UiToast` selects one according to its toast type. A matching snippet is available in `.vscode/css_toast_colors.code-snippets`.

These solid backgrounds are specific to toast cards and are separate from shared palettes and the semantic `--status-*` colors used for inline states and validation. Dark values are selected automatically through `prefers-color-scheme`.

The close button is transparent at rest. `UiToast` locally defines its hover and pressed backgrounds with `color-mix(in srgb, <toast background>, var(--plt-neutral-text-default) <amount>)`, using 10% on hover and 20% while pressed. The shades darken in light mode and lighten in dark mode while remaining tied to the toast's background. Text, both icons and the keyboard-focus outline keep the neutral palette; generic button styling and shared palette tokens remain unchanged.
