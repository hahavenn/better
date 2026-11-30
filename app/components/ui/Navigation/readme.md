# Navigation

`UiNavigation` and `UiNavigationItem` compose internal page and heading navigation from slots. They own list/link presentation, responsive nested items, current-location attributes and native activation handling. Consumers own destinations, localized text, feature logging and execution of transitions. Use them in the `navigation` slot of [SidebarLayout](../SidebarLayout/readme.md), or in another compatible page layout.

## UiNavigation

Props: `label: string` is the accessible name of the `nav`; `isNavigating?: boolean` (default `false`) sets `aria-busy`, makes the navigation inert and suppresses repeated accepted item activations. Pass the same parent-owned state to the sidebar's mobile trigger.

The default slot contains `UiNavigationItem` components. The root renders a `nav` and an unordered list; do not supply your own list wrapper around its items.

The `navigate(destination: RouteLocationRaw)` event forwards the item's original destination for an ordinary left click or keyboard-generated activation. A selection of the current address is still emitted, allowing the consumer to close a mobile dropdown. Router transitions and feature logging remain consumer-owned. Modified, middle-button and already-cancelled clicks are left to native link behavior and do not emit selection.

## UiNavigationItem

Props: `to: RouteLocationRaw` is an internal Vue Router destination; `icon?: UiIconProps` configures an optional icon (see [Icon types](../Icon/types.ts)). Full paths, named destinations and same-page hashes are supported using Vue Router resolution.

The default slot supplies the link label. Keep it to text or noninteractive inline content; the component supplies the link itself. The optional `children` slot contains nested `UiNavigationItem` components for heading/subsection links. Items render their own `li`; do not wrap them in another `li`.

Top-level links use [UiLinkButton](../Button/readme.md). Top-level destinations without a hash are current when their resolved path matches the current path, irrespective of query/hash, and expose `aria-current="page"`. Any destination containing a hash matches both path and hash and exposes `aria-current="location"`, including a flat list of heading links. Nested links use lighter anchor styling and always match path/hash with `aria-current="location"`. The current nested link’s leading border uses the thematic palette’s `border-active` color, falling back to the default palette when no theme is provided. Current-state styling intentionally ignores query parameters. Hash/location current state activates after mounting so server-rendered markup and hydration agree when a URL contains a fragment.

At widths of `80rem` and above, only the current top-level item's children are visible and checkmarks are hidden. Below that breakpoint all children are visible and current links have a checkmark. This is a section/heading hierarchy: further nesting uses the same nested-link treatment. Labels, icon choices and link destinations remain consumer-owned. Use the same breakpoint as SidebarLayout.

Items must be descendants of UiNavigation. The internal `UiNavigationKey` context forwards selection and pending state; `UiNavigationNestedKey` distinguishes top-level and nested presentation. Consumers do not need to provide or inject these keys. Neither component exposes models or methods; items have no public events of their own.

Links preserve native keyboard operation and visible focus styling. Ordinary activations are intercepted in capture phase before NuxtLink's own transition handler. Ctrl/Cmd/Shift/Alt and middle-button activations retain their browser behavior. All styles use the shared palette, spacing and transition tokens.

## UiNavigationTrigger

`UiNavigationTrigger` supplies the standard mobile trigger for SidebarLayout, with left-aligned label content, an optional leading icon, a trailing expand/collapse arrow and label truncation. It wraps UiButton and preserves its native button semantics and focus/loading behavior. It does not depend on settings, routes or a navigation controller and can also control another dropdown. In light mode its resting background uses the shared white surface with the palette's surface foreground for text and inherited icons; hover, active and keyboard-focus fills use on-fill foregrounds. Disabled/loading retains the ordinary muted button styling. Dark mode retains the ordinary button fill. The trailing arrow inherits the button text color in every state, independently of any leading-icon palette override.

Props: `open: boolean` and `panelId: string` are required and map to `aria-expanded` and `aria-controls`; pass the corresponding layout/dropdown trigger slot values. `icon` and `isLoading` reuse [UiButton's prop types](../Button/types.ts); the icon is optional and loading defaults to `false`. Loading disables the button, exposes `aria-busy`, replaces the leading icon with a spinner and hides the trailing arrow while retaining the label.

The default slot supplies the label, including any consumer-owned accessible context. Native attributes and listeners fall through to the button; use `@click="toggle"` to request expansion. There are no declared component events, models, exposed methods or provide/inject contracts. Expansion is controlled by the consumer; clicking does not change `open` internally. The component does not hide itself at any breakpoint; SidebarLayout owns its responsive placement. The layout's `navigation-trigger` slot still accepts a custom control.

## Transition lifetime

Instantiate `useNavigation` in a persistent parent above a dropdown's contents. It returns readonly `isNavigating` state and `navigate(to, options?)`. It ignores repeat transitions while pending, resolves the destination and compares its full address including query/hash, then calls Nuxt `navigateTo` when needed. Pending state clears after success, aborted navigation or rejection; errors propagate to the caller after cleanup. Each invocation has independent state.

`options.onSelect?: () => void` runs for every accepted selection, including a current-address no-op, and can close a dropdown. `options.beforeNavigate?: (destination: RouteLocationResolved) => void` runs only before an actual transition, after the pending guard and no-op check. Use it for feature-owned action logging or similar contextual work. No hook runs for a rejected repeat while pending. An item root can contain nested actions, so do not put a feature action-log target on that root; log the accepted result through `beforeNavigate`. Internal destinations follow normal Vue Router semantics; this API is not intended for external URLs.

## Usage

```vue
<UiSidebarLayout :is-navigation-loading="isNavigating">
  <template #title><h1>{{ title }}</h1></template>
  <template #navigation-trigger="{ open, panelId, toggle }">
    <UiNavigationTrigger
      :open="open"
      :panel-id="panelId"
      :is-loading="isNavigating"
      @click="toggle"
    >
      {{ currentSectionLabel }}
    </UiNavigationTrigger>
  </template>
  <template #navigation="{ close }">
    <UiNavigation
      :is-navigating="isNavigating"
      :label="navigationLabel"
      @navigate="navigate($event, { onSelect: close })"
    >
      <UiNavigationItem :to="pagePath" :icon="{ icon: 'settings' }">
        {{ pageLabel }}
        <template #children>
          <UiNavigationItem :to="{ path: pagePath, hash: '#details' }">
            {{ detailsLabel }}
          </UiNavigationItem>
        </template>
      </UiNavigationItem>
    </UiNavigation>
  </template>
  <NuxtPage />
</UiSidebarLayout>
```

For a flat table of contents, place items such as `<UiNavigationItem to="#details">{{ detailsLabel }}</UiNavigationItem>` directly in UiNavigation; a parent section item is not required. Only the matching heading becomes current.

Create `const { isNavigating, navigate } = useNavigation()` once in the parent setup and explicitly import the composable and components. Use UiNavigationTrigger for the standard trigger or supply a custom control through the layout slot, forwarding busy state to that control. Arbitrary link content does not close the dropdown; `onSelect` coordinates that consumer action.
