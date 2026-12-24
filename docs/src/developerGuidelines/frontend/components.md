# Frontend components

Vue components own rendering, interaction, focus, and local UI state. Domain state and server operations are delegated to stores and composables, while reusable visual behavior belongs in the shared UI component library.

[[toc]]

## Component boundaries

A `.vue` file does not export types, constants, or functions. Types owned by that component, including public props, emits, and provide/inject contracts, live in an adjacent `types.ts` or `provideInject.ts`. Trivial types used only inside one script may stay inline.

Use props for parent-owned input, emits for child events, `defineModel` for an intentional two-way component contract, and provide/inject for descendant context. Do not use provide/inject to imitate global application state.

Every component prop needs an English multiline JSDoc comment immediately before its declaration, both in adjacent `types.ts` files and inline `defineProps` declarations. Explain its purpose, relevant behavior, units and the meaning of `null` or omission; use `@default` for defaults. Keep comments synchronized with implementation changes. See [JSDoc conventions](../codeStyle.md#comments-and-jsdoc).

## UI components

Build feature UI from existing components under `app/components/ui/`. They centralize accessibility, loading, focus, palettes, sizing, and interaction behavior. Reuse project CSS tokens rather than embedding equivalent colors, spacing, shadows, or transitions.

For a page with a desktop sidebar and mobile dropdown, use [UiSidebarLayout](https://github.com/hahavenn/better/blob/main/app/components/ui/SidebarLayout/readme.md). Supply the navigation once through its slot; the consumer owns destinations and shared pending state, while the layout owns positioning and dropdown visibility. [UiNavigation and UiNavigationItem](https://github.com/hahavenn/better/blob/main/app/components/ui/Navigation/readme.md) provide reusable section/heading links, active matching, nested slots and native click handling. Use `UiNavigationTrigger` from the same group for the standard mobile button, passing the layout slot’s `open`/`panelId`, a label slot, optional icon and loading state, and `@click="toggle"`; the layout slot also accepts custom controls. Keep feature registries, translations and action-log semantics in the consumer.

UI components are reusable visual primitives. Their public inputs come through props, models, slots, and provide/inject contracts; they do not import feature or application-state stores.

Bind palette-dependent CSS custom properties directly to the styled element with a computed `:style` on the initial render. A child can trigger layout before Vue applies a stylesheet `v-bind()`, so a border may briefly use the browser's default color and then animate to the theme color. Limit transitions to properties that should animate during interaction, such as the hover background or focus outline. Check a cold reload as well as hover, focus, selection and theme changes. Preserve reduced-motion behavior. When control sizes depend on the viewport, expose both size tokens during server rendering and select the active one with a CSS media query. This keeps the initial inline styles identical during hydration on phones and larger screens.

`UiButton`, `UiLinkButton`, `UiInput`, `UiTextArea`, `UiCheckbox`, `UiSelect`, `UiDropdown`, `UiTutorial`, `UiDivider` and `UiCustomScroll` use the shared thematic palette by default through `useThematicPalette` (default `true`). They share `useUiPalette`, a reactive resolver that reads the injected context without importing stores. `EmptyStateAction` and `SelectionActions` preserve that default when forwarding to their controls. UiTutorial colors its tooltip border. UiEditableField edits its native slotted text without a palette prop. Dropdown colors its panel border and internal scrollbar; the trigger and slotted controls resolve their own flags independently. The application resolves the persisted `themePalette` preference in Pinia and provides a readonly effective-color ref, defaulting to neutral. The theme takes precedence over `palette`; pass `:use-thematic-palette="false"` for an explicit/default palette, or rely on the ordinary fallback when no provider exists. Exceptions are declared at individual call sites rather than inferred from headers, menus or action labels. See the [button API](https://github.com/hahavenn/better/blob/main/app/components/ui/Button/readme.md#thematic-color) and [state lifetime](./state.md#thematic-color).

## Shared application components

Components under `app/components/shared/` coordinate reusable application-level behavior that does not belong to one space type or feature branch. Unlike UI primitives, they may depend on frontend stores when the shared workflow owns that state. Keep feature-specific behavior in its feature component tree rather than moving it into `shared/` merely for reuse.

Use [UserAvatar](https://github.com/hahavenn/better/blob/main/app/components/shared/UserAvatar/readme.md) for profile-photo presentation. Its size token controls both dimensions; corners always use the shared 20% radius. Consumers own the image URL, border and interactive behavior. Header controls opt into inherited fallback-icon coloring with `inheritColor`; ordinary profile presentation keeps the default foreground. The component does not load profile metadata or own editor/camera state.

Use `DateTimeDisplay` for account-formatted dates and timestamps. Pass a canonical `YYYY-MM-DD` value with `kind="date"` for calendar-only values such as birthdays; default timestamp input is exact UTC ISO with milliseconds. Timestamp `mode` chooses date, time or both; `relative` opts into the user's relative-label preference. Invalid/empty values show `emptyLabel` (default em dash) without a false `<time datetime>` value. Preferences and device timezone come from the scoped `useDateTimePreferences`; do not fetch settings separately for each date. Pure formatting, parsing, masks and calendar operations live in the cohesive `app/utils/dateTime` utility.

Use shared `DatePicker` for automatic locale/date-format/week-start preferences and timezone-aware today. It forwards UiDatePicker's other props, canonical model, `inputState` and exposed `focus()`. Track unfinished drafts through `inputState`; the canonical model alone cannot establish form validity or dirty state. Use [UiDatePicker](https://github.com/hahavenn/better/blob/main/app/components/ui/DatePicker/readme.md) directly only when the consumer supplies those preferences explicitly.

Prefer VueUse composables for common browser and Vue behavior such as event listeners, click-outside handling, focus, element size, and local storage.

## UI component documentation

Every UI component group has a `readme.md` next to its component files. Closely related components in one directory may share a README. This local document is the consumer-facing source for the component and must change together with its public contract or user-visible behavior.

Document every applicable part of the public API:

- Props and their defaults.
- Models and emitted events.
- Slots and slot props.
- Exposed variables and methods.
- Provide/inject APIs intended for consumers.
- Loading, disabled, and validation states.
- Keyboard interaction, focus management, accessibility, responsive behavior, and layout constraints.

Examples use Vue template naming such as kebab-case props and listeners, and they use valid project palettes, size tokens, and other values. Link to the actual source of complex or generated types instead of copying an exhaustive list that can become stale.

Before completing a public API change, compare the component implementation, adjacent `types.ts`, README, usages, and tests. Renaming or removing an API requires updating all of them in the same task.

## Dialogs

Use `UiDialog` for custom modal content and `UiConfirmDialog` for confirmations, especially destructive operations. These components provide teleportation, focus trapping and restoration, Escape and overlay behavior, and the required dialog ARIA wiring.

Do not use `window.confirm` or implement a separate overlay for feature actions. Keep a confirmation dialog open while its async action runs, expose the action's loading state, and close it only after the desired result.

Dialog headers use the built-in UiDialog close button; standalone modal owners reuse UiDialogCloseButton. It is red outlined and transparent at rest, with a fixed active red icon independent of the selected theme. Result actions are filled; auxiliary actions are transparent. Place secondary buttons in `#actions` and acceptance in `#primary-action`; UiDialogActions owns right alignment, full-width primary-first mobile columns and a row fallback below 32rem of visible height. Use `fullscreen="mobile-tablet"` selectively for media preview, camera and image editing. Headers/actions stay outside content scrolling; UiContainer and dialog surfaces share their background. See the [dialog contract](https://github.com/hahavenn/better/blob/main/app/components/ui/Dialog/readme.md).

Active modal surfaces globally suppress the upload-panel positioning offset through body inheritance without changing its measured html value. Background page scrolling remains allowed; modal contents retain their own themed scroll regions. New floating consumers should use the shared offset rather than add component-specific dialog detection.

## Toasts

Toast state lives in `useToastsStore`; feature code calls the stateless `useToast()` interface. Toast types are `success`, `info`, `warning`, and `error`. Request errors should normally flow through `useSafeFetch` instead of creating ad hoc error messages in every component.

## Tests

Standalone logic belongs in unit tests. Rendered behavior, emitted events, focus, keyboard interaction, and Nuxt injections belong in the Nuxt project. Browser layout, navigation, and visual behavior belong in Playwright.

Every user-facing component must have corresponding Nuxt coverage, while end-to-end scenarios should test the feature rather than repeat every child component case. See the [testing overview](../../testing/_.md).

UI and shared application component tests cover the same observable public contract described by their documentation. Test representative variants rather than duplicating equivalent scenarios, avoid assertions against Vue internals or incidental DOM structure, and add a regression case for every component bug fix.
