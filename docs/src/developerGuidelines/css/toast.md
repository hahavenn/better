# Toast colors

Toast notification colors are selected inside [`UiToast.vue`](https://github.com/hahavenn/better/blob/main/app/components/ui/Toast/UiToast.vue) from the same shared palettes used by `UiAlert`: success uses green, info cyan, warning amber and error red.

The component uses the selected palette's `bg-default` token for its background and `text-default` token for its text. Light/dark changes follow the shared palette tokens automatically. Use the existing palette snippet in `.vscode/css_palettes.code-snippets` when working with these colors.

Toast text and the leading icon use the mapped palette's `text-default` color, matching the corresponding alert. The close button receives that same palette, explicitly disables application thematic coloring and stays transparent at rest; its hover, active and keyboard-focus colors come from the matching shared `UiButton` palette states.
