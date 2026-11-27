# ContextBar

`ContextBar` is the application's visual shell for an active feature context. It teleports to `body`, centers above the page content, and supplies a persistent gradient outline, a content slot, a divider and an accessible close button. It owns no mode state or actions dropdown.

## Usage

```html
<ContextBar
  v-if="mode.isActive.value"
  close-action-log="entity.mode.close"
  :close-label="t('close_mode')"
  :is-loading="isPending"
  @close="mode.close"
>
  <span role="status">{{ t('mode_title') }}</span>
</ContextBar>
```

The feature activates its `useContextMode` owner explicitly before showing the bar and completes its actual mode on close. The common controller prevents participating modes from competing for this position; rendering the shell alone does not register a mode. Use [`SelectionActions`](../SelectionActions/readme.md) when a feature needs a selection summary and bulk-action dropdown.

## Public contract

| Prop                             | Meaning                                                                     | Default  |
| -------------------------------- | --------------------------------------------------------------------------- | -------- |
| `close-label: string`            | Required accessible name and tooltip of the close button.                   | Required |
| `close-action-log: string`       | Required stable feature action target forwarded to the button.              | Required |
| `is-loading?: boolean`           | Marks the bar busy, disables the close control and blocks `close` emission. | `false`  |
| `use-thematic-palette?: boolean` | Applies the shared palette to the divider and close control.                | `true`   |

The default slot supplies feature-owned content. The `close` event has no arguments and is emitted only when the close button is activated outside loading. There are no models, exposed methods or provide/inject APIs. Loading does not make arbitrary slot content inert; its owner must disable actions that cannot run while pending. The active outline remains visible even when the bar is not busy and respects the application's motion settings.

## Placement, keyboard and focus

The shell fits `var(--s-18)` or the available viewport width. Normally it sits below the application header. `--context-bar-top` overrides that position; fullscreen supplies the top inset and reserves a row while a `[data-context-bar]` host exists. The shell uses the sticky layer, below dialogs and the application header.

The owner supplies localized status text and any necessary live-region semantics. Escape is coordinated by the application: overlays and editors retain priority before the active mode's close guard. The shell has no independent Escape handler or focus restoration; the feature returns focus to a meaningful surviving control when its mode ends.
