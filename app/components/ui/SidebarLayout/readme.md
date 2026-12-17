# SidebarLayout

`UiSidebarLayout` arranges a sticky sidebar beside centered content at widths of `80rem` and above. Below that breakpoint the sidebar becomes a full-width sticky dropdown below the application header. It owns layout and dropdown state; consumers own navigation content, routes, active items, labels and requests.

## Props

- `isLoading?: boolean` — passes loading to the content `UiContainer`: its outline appears and its content, including the desktop sidebar, becomes inert. Default: `false`. The mobile trigger is outside this container and remains available.
- `isNavigationLoading?: boolean` — passes loading to `UiDropdown`, blocking its panel and user-driven open/close actions. Default: `false`. Apply the same state to the trigger button to show busy feedback and prevent repeated navigation. It does not block the desktop sidebar; consumers own any pending-action guards there.

The layout exposes no models, events, methods or provide/inject API of its own. Descendants of its container can use the existing [Container loading API](../Container/readme.md).

## Slots

- `title` (optional) — sidebar heading. On smaller screens a visually hidden copy supplies the same heading to assistive technology.
- `navigation` — one description of the navigation, used in the desktop sidebar and the mobile dropdown. Receives `close(): void` to dismiss the dropdown after an accepted action and `placement: "sidebar" | "dropdown"` identifying this slot instance's static render location. Calling `close` from the sidebar is harmless. Closing is programmatic and works even while `isNavigationLoading` is true.
- `navigation-trigger` — complete mobile trigger control. Receives `open: boolean`, `panelId: string` and `toggle(): void`, matching [Dropdown](../Dropdown/readme.md). Connect `aria-expanded` and `aria-controls`, provide an accessible name, call `toggle` on activation and forward navigation loading to the control.
- default — main content, inside the container and a centered column.

Slot content may have multiple mounted instances. Keep shared request/navigation state in the consumer above the layout, avoid fixed DOM IDs in repeated slots, and use unique per-instance IDs when necessary. The desktop sidebar stays mounted while CSS hides it; mobile dropdown content mounts only while open. The mobile trigger mounts after hydration so client-only route details can appear safely. No viewport-dependent JavaScript branch is needed. Hidden desktop/mobile regions are excluded from keyboard navigation and the accessibility tree through `display: none`.

Supply a labelled `nav` in the navigation slot and choose headings appropriate to the page. The layout does not infer navigation semantics from arbitrary slot content. Use `placement` to render location-specific controls only where they belong, avoiding duplicate controls that depend on later CSS hiding. This value is fixed by the render location, not measured from the viewport, so it is stable during SSR and hydration. Media queries at `80rem` still control the layout's responsive visibility. [UiNavigation and UiNavigationItem](../Navigation/readme.md) supply reusable page/heading links, current-location matching and responsive nested items for this slot. The same group provides `UiNavigationTrigger` for the standard mobile button; its label and optional leading icon remain consumer-owned.

## Layout and interaction

The sidebar takes up to `25%` of the layout, capped at `20rem`. Its navigation scrolls within the viewport below the title. Main content has a desktop maximum width of `48rem` and must be allowed to shrink. Long title text wraps within the sidebar width, with automatic language-aware hyphenation where supported and an arbitrary-word break fallback. Consumers still need to keep the resulting title within the available sidebar height. The layout expects the application `--header-size` and standard page spacing. Keep ancestors free of properties that create a containing block for fixed dropdowns; see the Dropdown caveats.

The mobile panel matches its trigger width and inherits Dropdown positioning, scrolling, reduced-motion handling, Escape/outside-click closure and focus restoration. Consumers explicitly call `close` after selection; arbitrary slot clicks do not close the panel automatically. Container loading does not change dropdown loading.

## Usage

```vue
<UiSidebarLayout
  :is-loading="isSaving"
  :is-navigation-loading="isNavigating"
>
  <template #title>
    <h1>{{ title }}</h1>
  </template>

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
      <UiNavigationItem :to="sectionPath">{{ sectionLabel }}</UiNavigationItem>
    </UiNavigation>
  </template>

  <NuxtPage />
</UiSidebarLayout>
```

Create `const { isNavigating, navigate } = useNavigation()` once in the persistent parent setup; explicitly import the composable and components. The controller retains pending state when the mobile navigation slot unmounts. Feature-specific lists can wrap UiNavigation while forwarding its destination event.

## Subsections

`UiSubsections.vue` in this folder groups subsections within `UiSidebarLayout` content. It is specific to this layout, not a general-purpose spacing wrapper. Place sections and optional intervening `UiDivider` components directly in its default slot. It supplies a vertical gap of 28px below `80rem` and 32px from `80rem`; do not repeat these values in feature styles or give the divider compensating margins. Internal spacing remains owned by each subsection.

The component has only a default slot and forwards native attributes to its root div. There are no props, models, events, exposed methods or lifecycle resources. Settings, profile and administration use it; single-subsection pages need no extra wrapper.

```vue
<UiSidebarLayout>
  <UiSubsections>
    <section><!-- First subsection --></section>
    <UiDivider />
    <section><!-- Second subsection --></section>
  </UiSubsections>
</UiSidebarLayout>
```
