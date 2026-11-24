# EmptyStateAction

`EmptyStateAction` renders the prominent action offered when a feature has no entities yet. It reuses the application button primitives and provides the shared dashed card appearance, add icon, title and action text without owning feature state or localization.

## Local action

Omit `to` and handle `activate` when the owning feature performs an in-place action:

```html
<EmptyStateAction
  :action-label="t('empty.action')"
  :title="t('empty.title')"
  @activate="openCreationForm"
/>
```

The component renders a native button through `UiButton`. The shared thematic palette is enabled by default; pass `:use-thematic-palette="false"` to retain the ordinary palette. The title and secondary text remain independent of this choice.

## Navigation action

Pass `to` when the empty-state action navigates:

```html
<EmptyStateAction
  :action-label="t('empty.action')"
  :title="t('empty.title')"
  :to="$localePath(PATHS.CREATE)"
/>
```

The component renders a link through `UiLinkButton`. The route is not handled programmatically.

## Props and events

- `title: string` — primary empty-state message rendered with strong emphasis.
- `actionLabel: string` — secondary line describing the available action.
- `useThematicPalette?: boolean` — use the shared thematic palette (default `true`). It follows the same provider/fallback behavior as `UiButton` and `UiLinkButton`.
- `to?: RouteLocationRaw` — switches the control from a button to a link with this destination.
- `activate` — emitted when the button variant is activated. The link variant navigates and does not emit it.

## Ownership and accessibility

Consumers own localization, placement, width constraints, feature behavior and stable `data-action-log` targets. Attributes placed on `EmptyStateAction` fall through to its concrete button or link. The component keeps native keyboard and accessible-name behavior through the underlying UI primitive; the surrounding feature remains responsible for its section or page heading and any focus movement after activation.
