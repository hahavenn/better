# Typography

Global typography is initialized by [`app/assets/main.css`](https://github.com/hahavenn/better/blob/main/app/assets/main.css), which applies the system font stack and the default `--s-8` font size and `--s-10` line height. Reusable typography rules are defined in [`app/assets/text/index.css`](https://github.com/hahavenn/better/blob/main/app/assets/text/index.css).

## Utility classes

| Class        | Purpose                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| `text_small` | Smaller supporting font size without overriding the current line height |
| `text_link`  | Underlined link text with a hover color on hover-capable devices        |

Matching snippets are available in `.vscode/text.code-snippets`.

## Headings

Native `h1` through `h6` elements receive shared font weights, sizes and line heights. Headings `h1` through `h4` use smaller values below `48rem`; use the native heading elements rather than recreating these styles in components.
