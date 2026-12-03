# AGENTS.md

Frontend guidelines. These rules apply to the `app/` directory and complement the root `AGENTS.md` — cross-cutting rules (imports, naming, JSDoc, timestamps, entity key ordering, verification, restrictions) live there and apply here as well.

Internal application query switches use the `__` prefix and are defined with their keys, accepted values and descriptions in `app/constants/internalQueryParameters.ts`. Consumers import those definitions; ordinary page queries remain feature-owned. Each feature owns validation, precedence and persistence of its switch. See [Internal query parameters](../docs/src/developerGuidelines/frontend/_.md#internal-query-parameters).

## app/assets/ (global CSS & design tokens)

- `app/assets/main.css` — single entry point, registered in `nuxt.config.ts` (`css: ["~/assets/main.css"]`). It imports `transitions/index.css`, `sizes/index.css`, `colors/_.css`, `shadows/index.css`, `loading/index.css` and `text/index.css`; it also holds the global reset and typography, focus-visible styling, smooth scrolling, the root layout for `#__better` (the root id set via `nuxt.config.ts` `app.rootAttrs`), fullscreen-mode rules, the `.a11y_visible` utility, and z-index / header-size variables.
- `app/assets/colors/` — color tokens, each defined with light values and overridden inside `@media (prefers-color-scheme: dark)` (dark mode relies on `prefers-color-scheme`, not a manual class):
  - `colors/_.css` — entry point of the folder, imports `surfaces.css`, `palettes.css` and `status.css`
  - `colors/surfaces.css` — `--surface-default` provides the shared field and panel background independently of control palettes; `--surface-page` provides the outer application background (light gray in light mode, the existing dark surface in dark mode). Keep these surfaces independent of neutral control fills
  - `colors/palettes.css` — palette tokens named `--plt-<palette>-<role>-<state>`; the CSS and generated lists are the catalog source of truth. Roles are `border`, `bg`, `text`, `surface-text`, `icon`; states are `default`, `hover`, `active`, `focus`, `disabled`. `text` is the foreground on palette fills; `surface-text` is the foreground on ordinary surfaces. Existing non-forest palettes preserve their original colors through aliases; saturated palettes, including forest, use white on fills and readable colored surface foregrounds in both themes. White-foreground palettes provide `border-on-fill-hover` for white checkbox-square hover borders; other palettes fall back to `border-hover`. Every palette's `border-default` references its `bg-default` in both themes. `icon-default` references `text-default`; standalone icons default to the surface context and may explicitly use `onFill`. Keep palette selection and theme adaptation in CSS, without runtime contrast checks or component branches on names. One-line palette-name comments determine generated catalog and picker order; keep forest with the other saturated palettes. The generator emits the shared list for API validation; do not maintain a separate server catalog. New names need matching labels in every locale of `ThemePaletteSettings.locales.json`. See [palettes](../docs/src/developerGuidelines/css/palettes.md).
  - `colors/status.css` — semantic status aliases: error/warning reference the red/amber `text-default`, and success references forest `surface-text-default` so it remains readable independently of white on-fill text

- `app/assets/sizes/` — spacing scale `--s-<n>` (rem values with px equivalents as comments, e.g. `--s-8: 1rem`), plus `outline.css` (`--outline-1`) and `borderRadius.css` (`--br-1`, `--br-2`, `--br-3`). Responsive breakpoints are `48rem` for tablet and `80rem` for desktop; use these rem values consistently in media queries. Use modern range syntax: `@media (width >= <breakpoint>)` when the breakpoint is inclusive and `@media (width < <breakpoint>)` for the range below it; do not use `min-width` / `max-width`
- `app/assets/text/` — typography: heading sizes and line heights (h1–h6, with narrower values below `48rem` for h1–h4), `.text_small`, `.text_link`
- `app/assets/transitions/` — transition tokens (e.g. `--transition__0`)
- `app/assets/shadows/` — elevation tokens such as `--shadow-1` for dropdowns and popovers
- `app/assets/loading/` — shared loading visuals: the `.loading_outline` class (a moving gradient ring drawn by a masked pseudo-element, plus `cursor: wait`), the 12 `.loading_gradient-<n>` color-pair modifiers, the `.loading_spinner` class (continuous rotation for a loader icon, e.g. the `progress_activity` icon of `UiButton` / `UiInput`) and the `@property --loader-angle` / `@keyframes` they animate. `UiContainer` owns request-region loading; other outline uses must define their own interaction and accessibility behavior. The variant numbers are mirrored by `LOADING_GRADIENT_TYPES` in `app/constants/loading/gradientTypes.ts`
- Global stacking layers are ordered as `--z-sticky` < `--z-header` < `--z-dialog` < `--z-toast`. Sticky page controls must use `--z-sticky` so they remain below the fixed application header and its dropdowns

Always reuse the existing color, size, border-radius, outline, shadow, transition and z-index tokens instead of hardcoding equivalent values. Dark mode is controlled by `prefers-color-scheme`; do not introduce a separate theme class. Any animation or transition not already covered by a shared token must provide a `prefers-reduced-motion` fallback. CSS motion is also disabled globally by the authenticated user's animation setting. Programmatic motion (Web Animations API, `requestAnimationFrame`, canvas, animation libraries and explicit smooth scrolling) must check `useReducedMotion`; feature code must not read the user-settings store or repeat `matchMedia` logic directly.

Prefer native CSS nesting in frontend styles. Nest descendant selectors, state selectors, pseudo-elements and responsive media queries under the nearest meaningful parent so the stylesheet mirrors the component's DOM hierarchy and keeps related rules together. Do not introduce artificial or excessively deep nesting when selectors are not structurally related.

Size-scale changes must be made in `app/assets/sizes/index.css` and propagated to the generated TypeScript type by running `npm run scripts:generators`.

## Frontend localization

- A message owned by one Vue SFC lives beside it in `<Component>.locales.json`, is connected with `<i18n lang="json" src="./<Component>.locales.json"></i18n>`, and is read through `useI18n({ useScope: "local" })`. Use local keys without repeating an unnecessary application or component namespace.
- A message stays in `i18n/locales/` when multiple independent components use it, a non-SFC module consumes it, or it represents a shared action, validation/error contract, or application concept. Promote a local message to the global catalog when it gains a second independent owner; do not duplicate the translation.
- Every local catalog contains every locale configured by `i18n.locales` in `nuxt.config.ts`, with the same key structure for each locale. The local composer may use global fallback for shared messages; do not copy global messages into a component catalog.
- Ownership follows meaning and lifecycle rather than the current number of literal usages. See [`docs/src/developerGuidelines/frontend/localization.md`](../docs/src/developerGuidelines/frontend/localization.md) for the complete decision rules and examples.

## app/components/spaces/content/ (type-specific space content)

- `content/_.ts` maps space types to optional main content components rendered by `ActiveSpace.vue`. The complete registration, loading, narrowing, state, and testing requirements for a new type live in [`docs/src/developerGuidelines/howToAddSpaceType.md`](../docs/src/developerGuidelines/howToAddSpaceType.md#9-implement-the-frontend)

## app/components/spaces/controls/ (type-specific space controls)

- `controls/_.ts` maps space types to optional controls rendered in the active-space header. See the [new space type guide](../docs/src/developerGuidelines/howToAddSpaceType.md#91-register-applicable-ui-extension-points) for the component contract and registration rules

## app/components/spaces/more/ (type-specific "more" dropdown options)

- `more/_.ts` maps space types to optional content rendered inside the common more-options dropdown. See the [new space type guide](../docs/src/developerGuidelines/howToAddSpaceType.md#91-register-applicable-ui-extension-points) for the component contract and registration rules

## app/components/spaces/creation/ (type-specific post-creation actions)

- `creation/_.ts` maps space types to optional components that interpret opaque type-owned action data after the common space form creates a space. The common creation page controls pending state and navigation but never inspects or executes concrete type behavior. Type components own requests, feedback, and local translations, then emit whether centralized session-ending navigation took over

## app/components/spaces/tutorial/ (space creation and type-specific tutorials)

- `SpaceCreationTutorial.vue` owns the creation-form offer, account-level `acknowledgedSpaceCreationTutorial`, informational steps and route/session lifetime. It uses common form targets and never inspects concrete type settings or submits the form. Its acknowledgement is independent of the type tutorials below
- `tutorial/_.ts` maps space types to optional renderless providers of localized type-owned `UiTutorialStep` values. `SpaceTutorial.vue` owns the offer, acknowledgement, lifecycle, common space-menu/switcher steps and error feedback; a type provider owns only its feature steps and may use the provided event channel to confirm asynchronous feature results. Keep target constants beside the owning common or type-specific area under `app/constants/spaces/tutorialTargets/`

## app/pages/__test/ (manual testing pages)

- Keep retained pages for manual testing and visual inspection of specific functionality under `app/pages/__test/`, with descriptive subject filenames such as `palettes_ui_element.vue`. Nuxt derives the `/__test/<subject>` route from the directory and filename; keep these pages out of product navigation.
- Add a multiline English JSDoc near the start of each page's `<script setup>` explaining its purpose and what it helps inspect. Reuse existing UI components and tokens; keep reusable behavior in its production owner.
- Preview labels on these pages may be hardcoded in English directly in the template without a locale JSON file. Use `i18n: false` for an unprefixed manual-test route. Normal product localization rules remain in effect elsewhere.
- Keep temporary preview choices in component-owned Vue state unless persistence is explicitly requested. A fresh component instance starts from the page's declared defaults.
- Manual inspection pages complement automated tests for shared UI and feature contracts; they do not replace that coverage.

## Frontend API requests

- On the frontend, ordinary requests to the API use `safeFetch` (`app/utils/fetch/safeFetch.js`, imported as `~/utils/fetch/safeFetch.js`) — never `$fetch` directly.
- Resumable file bodies are the scoped exception: the session-owned upload store uses `tus-js-client`, bridges `401` to the central session lifecycle and owns cancellation/retries. File lifecycle JSON requests still use `useSafeFetch`; native media/download links use protected file URLs. See `docs/src/entities/spaces/notes/files.md`.
- `safeFetch` is a wrapper around `$fetch` that **never throws** on error responses and automatically retries the request (up to 3 times) when the server responds with 503.
- It returns a result object instead of throwing:
  - success — `{ ok: true, data }` where `data` is the response body (`undefined` by default for endpoints that return no body, e.g. 204 — pass the expected type explicitly via `safeFetch<SomeResponse>(...)`)
  - failure — `{ ok: false, error: { cancelled, code, message } }` where `code` is a numeric HTTP status (`0` when unavailable, e.g. network failure) and `message` is `null` when the error has no meaningful message
- Failure results always include `error.cancelled`. Cancellation is silent: release pending UI without showing component-owned error messages or retrying. `useSafeFetch` adds the application/session signal; preserve caller signals and deadlines. Logout and centralized session termination stop the request generation before session DELETE, including native auth refresh, upload and preview work; only same-origin session DELETE bypasses the boundary. The request owner reopens after navigation (or failed logout), so never resume it inside individual feature reset methods. See [request cancellation](../docs/src/developerGuidelines/frontend/requests.md#session-request-cancellation).
- Handle both branches explicitly (`if (result.ok) { ... } else { ... }`) instead of wrapping calls in `try`/`catch`.
- When a request starts while the client is authenticated, `useSafeFetch` treats a `401` response as a centrally managed session-ending signal. Feature components must not independently clear the session, navigate to authorization or show a competing generic error for that response; `sessionLifecycle` deduplicates concurrent failures, clears session-dependent state, navigates and shows the session-ended toast.
- Reserve `401` for a missing, expired or invalidated session. A valid session with an incorrect current password uses `403`, so credential field errors never trigger centralized session termination. Authentication requests made while the client is anonymous may still receive `401` without entering the session-ending flow.
- A control that triggers an API request and stays on screen while it runs must report the in-flight state: a `UiButton` (or a component wrapping it) rendering the request switches to `isLoading` — spinner, native `disabled`, `wait` cursor, `aria-busy` (see `app/components/ui/Button/readme.md`) — and its handler exits early while a request is already in flight, so a repeated click cannot start a second one. The exception is requests the user does not wait for (debounced autosave, background refetch), where a loader would only flicker
- A request that updates a whole region (space area, list, panel) must not be tracked with a local `isLoading` flag in the component — mark the nearest `UiContainer` through `useContainerLoading` (`app/composables/useContainerLoading.ts`), whose gradient outline shows that the region is being updated. Register the operation with `track` (released in `finally`) or manually with `start`; operations are counted, so overlapping requests keep the outline until the last one finishes. The default `blocking: true` also blocks the region content (`inert`, `wait` cursor); pass `blocking: false` for background requests the user does not wait for (see `app/components/ui/Container/readme.md`)

## Frontend navigation

- A control that starts a navigation (`navigateTo`, a redirect after a request, e.g. logout) must report the in-flight state while the transition is being resolved — a `UiButton` (or a component wrapping it) switches to `isLoading`; a non-button control (e.g. `UiSwitcherSlash`) is blocked via its `disabled` prop. The transition is not instant, so without the flag the control looks unresponsive and a repeated click can start the navigation twice
- The handler exits early while a navigation is already in flight. An action that leaves its owning page does **not** reset the flag on success: the control unmounts (a request that ends with a navigation keeps the same flag through the redirect — no separate flag is needed). For repeatable menus that stay mounted across child-route or hash changes, instantiate `useNavigation` in the persistent parent above dropdown content; its invocation-local pending state resets in `finally` after success, abort or failure. Pass selection/closing through `onSelect` and feature-owned logging through `beforeNavigate`; shared `UiNavigation` / `UiNavigationItem` components own only presentation, current-location matching and native activation handling
- Intermediate frontend routes that must restore the initiating internal route use `useBackUrl`; do not persist return navigation in a store or accept an unvalidated route-query value. Route middleware passes its `to.fullPath` as the composable's invocation-level default instead of reading the router's current route. Authentication flows use the narrower `useAuthRedirect` wrapper so localized auth/home paths, cyclic-route exclusion and post-authentication history replacement stay centralized. A back URL restores location only and never replays an action, request or mutation

## User action logger

- Key feature actions use a stable `<entity>.<action>` target. When one concrete DOM click represents the action, put `data-action-log` on the feature-level consumer; a single document capture listener performs delegated collection, so do not add per-component click listeners for logging.
- Put DOM attributes on the concrete feature-level interactive element, never inside a generic UI component such as `UiButton` or `UiCheckbox`, because only the feature knows the semantic action. Never put a target on a dropdown/select container that contains several actions.
- Do not log every dropdown opening. Log the concrete trigger only when opening a specific entity menu, the global mobile menu, a separate mode, or an important hidden-action panel is itself diagnostically meaningful. If opening and closing without choosing anything produces no meaningful event, do not log the opening.
- For an ordinary `UiSelect`, filter, sort control, or setting, log the accepted result instead of list opening. Because keyboard selection may not create a click on an option, a feature handler may call `globalThis.betterActionLogger?.add(target)` after current-value, pending, and validity guards and before navigation or another contextual change. Do not also mark option clicks for that result.
- Targets use stable technical names such as `space.delete` or `noteItem.complete.toggle`; they do not contain localized text, entity names, IDs, DOM selectors or user-entered content.
- Components do not import logger utilities merely to provide context. The logger centrally adds the current route, active space type, serialized base settings and serialized type-specific settings.
- User IDs, entity IDs, usernames, field values and other user content must never be added to action logs. Programmatic logging is reserved for important results with no suitable single DOM click and still accepts only a target.
- See `docs/src/developerGuidelines/frontend/actionLogger.md` for enablement, storage lifetime, the fixed event contract and report submission behavior.

## Components

- `app/components/ui/` contains reusable visual primitives whose public inputs come through props, models, slots, and provide/inject contracts. They do not import feature or application-state stores.
- `app/components/shared/` contains reusable application components that may coordinate frontend stores or application-level behavior but are not owned by one space type or feature branch.
- Vue components (`.vue` files) must not export anything — no exported types, constants or functions
- A component's own types (its props, emit payloads, unions used by them, the provide/inject contract) live in a `types.ts` file next to the component — e.g. `app/components/ui/Button/types.ts` declares `UiButtonProps`, which both `UiButton.vue` and its `provideInject.ts` import from `./types`. Name them after the component: `UiButtonProps`, `UiDialogRole`, `UiContainerLoading`
- Icon configuration uses `UiIconProps.state` for the resting palette text state and `fixedState` to retain it through enabled hover/active/focus. Icon-owning controls share the resolver in `components/ui/Icon/__getColor.ts`; disabled/loading takes precedence and uses the control palette's disabled foreground. Forward both fields when a component explicitly reconstructs icon props.
- Such a `types.ts` is the home of _that_ component's types, and other components may import from it (e.g. `UiSelectOption` from `app/components/ui/Select/types.ts` is used by `SpacesTabList.vue`). A type not owned by a single component — shared across several of them, or needed on both client and server — belongs in `app/types/` (frontend) or `shared/types/` (both client and server) instead
- Trivial types not referenced outside the component (e.g. a union used only in a local `defineProps` / `defineEmits`) may be declared inline directly in it

## Reactivity

- Use `shallowRef` instead of `ref` whenever deep reactivity tracking of the value's nested properties is not needed (primitives, objects that are replaced wholesale, DOM elements, etc.); use `ref` only when nested reactive mutation tracking is actually required

## State management (Pinia vs composables)

- Generate temporary client-owned identifiers with browser APIs, without importing `uuid` or another ID library into client code. Use `app/utils/createLocalId.ts` when a UUID is required by a draft or upload contract: it prefers `crypto.randomUUID()` and falls back to `crypto.getRandomValues()` on origins where the native UUID method is unavailable. Do not use `Math.random()` or timestamps for identifiers that must survive persistence or distinguish concurrent operations. Generate them in client actions rather than SSR/hydration rendering. Server-owned entity IDs remain the server's responsibility. See [Client-owned identifiers](../docs/src/developerGuidelines/frontend/_.md#client-owned-identifiers).

- Shared mutable state lives in Pinia stores (`app/stores/<domain>/`), including feature-local UI modes shared across sibling component branches. Never keep shared state in module-level variables of composables: it can leak between SSR requests, persists implicitly across consumers and tests, and is invisible to Pinia devtools
- `themePalette` is a persisted user setting: a generated palette name or `random`, default `neutral`. `app/stores/themePalette.ts` resolves it with one hydrated non-neutral random candidate per document. `app.vue` supplies a readonly effective color through `THEME_PALETTE_KEY` (`constants/color/themePaletteKey.ts`), gated to neutral for anonymous/unloaded sessions. Signing out resets the preference. UI primitives consume this general injection without importing stores. `UiButton`, `UiLinkButton`, `UiInput`, `UiTextArea`, `UiCheckbox`, `UiSelect`, `UiDropdown`, `UiTutorial`, `UiDivider` and `UiCustomScroll` use the shared thematic palette by default with `useThematicPalette` (default true), which takes precedence over `palette`; they share the reactive resolver in `composables/useUiPalette.ts`. UiTutorial colors its tooltip border. UiEditableField retains its native slotted text styling and has no palette prop. Dropdown coloring affects its panel border and internal scrollbar; its trigger and slotted controls resolve their own default-on flags independently. `EmptyStateAction` and `SelectionActions` also default to true when forwarding this flag. Declare exceptions explicitly with `:use-thematic-palette="false"`; a fixed `palette` alone does not override the theme. Do not infer exclusions from headers or dropdowns. Logout, deletion and trash controls explicitly disable thematic coloring at their owning call sites. UiConfirmDialog fixes cancel to transparent neutral and confirm to red/green; CurrentPasswordConfirmDialog disables the theme for its dangerous confirm variant. Preserve their existing explicit/default palette and icon configuration. Omit redundant true bindings at call sites; wrappers must still forward their reactive prop. Without a provider, controls retain their explicit/default palette. Settings > Application owns the localized swatch-grid picker and immediate save/rollback flow. See `components/ui/Button/readme.md` for the public control contract.
- `plugins/themePaletteSync.client.ts` synchronizes successfully saved theme preferences across same-origin tabs of the same account through BroadcastChannel invalidations and authoritative settings reloads. Queue incoming changes while a local load/save is active; never broadcast optimistic/failed/no-op updates or refresh responses. Random candidates remain document-local. The plugin scope owns channel/watch/subscription cleanup.
- Composables (`app/composables/`) are selectors or reusable behavior: they may compute derived values from stores (e.g. `useActiveSpace` joins the active id from `useActiveSpaceStore` with the spaces list from the spaces store) and may own state scoped to one invocation, but they must not create an implicit shared singleton through module-level refs
- Stores within one domain folder must not import each other in a way that creates cycles: a sub-store (e.g. `active.ts`) holds only its own state; cross-store composition happens in the parent store (`index.ts`) or in a composable — `noImportCycles` enforces this
- Every store that contains data owned by the current authenticated session must expose a reset operation and be registered in `app/utils/user/resetSessionState.ts`. Logout and centralized session termination call this utility so session-dependent state cannot leak to the next user; do not duplicate store reset lists at individual session-ending call sites

## Frontend testing

- New or changed standalone frontend logic must have unit tests in `tests/unit/` in the same task. This includes utilities, store actions and state transitions, and composables whose behavior can be tested without rendering a component
- Test observable behavior and edge cases rather than Vue/Pinia implementation details. Mock network, browser APIs and other external systems; unit tests must not use the real API, database, filesystem or network
- Component rendering, emitted events, keyboard/focus behavior and integration with Nuxt injections belong in the `nuxt` test project (`tests/nuxt/`), not in node-environment unit tests
- New or changed pages and application-shell behavior in `app.vue` must be covered in the `nuxt` test project in the same task, following the same requirement as component rendering and interaction behavior
- Do not duplicate API validation and backend edge cases in frontend unit tests. Test the frontend's reaction to representative success and failure results instead

## VueUse in components

- When working on Vue components, prefer VueUse composables (available via `#imports`, e.g. `useFocus`, `useEventListener`, `onClickOutside`) over hand-written logic for common UI tasks — event listeners, focus handling, click outside detection, element size observation, etc. Check if a composable already exists before implementing the behavior manually

## Accessibility (a11y)

All components and HTML markup must be built with accessibility in mind:

- **Semantic markup first** — use semantic HTML elements (`button` for actions, `a href` for navigation, `label` for inputs, native headings, lists, etc.) instead of generic `div`/`span` with click handlers. Never use clickable non-interactive elements without an explicit interactive role and keyboard support
- **Keyboard support** — every interactive element must be operable with the keyboard alone: focusable, reachable via `Tab`, activatable via `Enter`/`Space` (native semantics give this for free when the right element is used). Custom widgets (accordions, menus, tabs) must implement the corresponding ARIA keyboard patterns
- **Focus visibility & management** — never remove focus outlines without a replacement; use `--outline-1` for custom focus styles. When moving or removing focusable elements (modals, dynamically rendered lists), manage focus explicitly (focus trap in dialogs, focus restore on close — already provided by `UiDialog`)
- **ARIA attributes** — add `aria-*` / `role` only where native semantics are insufficient; prefer fixing the markup over adding ARIA. Dynamic regions reflecting state (e.g. validation errors, loading) must announce it via appropriate attributes (`aria-invalid`, `aria-describedby`, `aria-live`, etc.)
- **Accessible names** — every interactive element must have an accessible name: visible text, `aria-label`, or `aria-labelledby`. Icon-only controls must always carry a label. When the label must be invisible, use the `.a11y_visible` utility (element visible only in the a11y tree) from `app/assets/main.css`
- **Forms** — every input is associated with a `label`; errors are linked to their inputs via `aria-describedby` and marked with `aria-invalid`
- **Contrast & reduced motion** — never hardcode colors; use the existing palette tokens (`--plt-*`, `--status-*`), which already account for light/dark schemes. Respect `prefers-reduced-motion` when adding non-token animations/transitions

## Dialogs (user interaction)

- To interact with the user through a modal (confirmations, destructive actions, alerts, forms in a modal), use the existing ui components instead of hand-written overlays or `window.confirm`:
  - `app/components/ui/Dialog/UiDialog.vue` — modal primitive: `v-model`, `Teleport` to `body`, `role` (`dialog` / `alertdialog`), `Esc` and overlay click to close, focus trap, focus restore on close. The content is provided via the default slot; `aria-labelledby` / `aria-describedby` are wired through the ids exposed as slot props and provided to descendants (`UiDialogTitleIdKey` / `UiDialogDescriptionIdKey` from `app/components/ui/Dialog/provideInject.ts`)
  - `app/components/ui/ConfirmDialog/UiConfirmDialog.vue` — wrapper over `UiDialog` for confirmations: `title`, `description`, `confirmLabel`, `cancelLabel`, `type` (`confirm` uses green; `danger` uses red for destructive actions). Emits `confirm` (the dialog stays open — close it via the model after the action finishes) and `cancel`
- Use `UiConfirmDialog` for destructive / irreversible actions so the user explicitly confirms them

## Dropdown palettes

- `UiDropdown` accepts an optional `palette` for its panel's 2px `border-focus` outline. `useThematicPalette` defaults to true and colors the panel border and internal scrollbar ahead of `palette`; the trigger and slotted controls resolve their own flags independently. Set it to false for a fixed explicit or unaccented fallback. Without an effective palette, the border matches the panel's `--surface-default` background for a continuous edge and shadow; explicit `neutral` uses `neutral-border-focus`. Keep the trigger/dropdown relationship explicit at the call site by passing the same palette to both when needed. The component does not infer a palette from its trigger, icons or content; the panel uses `--surface-default` independently of its outline palette; the scrollbar uses the effective palette's `border-active` token with the generated default fallback, and loading behavior remains unchanged.

## Toasts (notifications)

- Toast state lives in the Pinia store `app/stores/toasts/` (`useToastsStore`): it holds the queue, generates ids and resolves the default `duration` (8000 ms). Show and dismiss toasts through the stateless `useToast` composable (`app/composables/useToast.ts`) — never keep toast state in a component or composable
- `useToastsStore.show()` centrally applies the authenticated user's toast preferences: disabled `success` and `info` toasts are not enqueued and return `null`; `warning` and `error` toasts are always enqueued. Feature callers never duplicate or override this filtering
- `UiToastHost` (`app/components/ui/Toast/UiToastHost.vue`) is mounted once in `app/app.vue`; it renders at most **3** toasts at a time (the rest wait in the store queue), teleports to `body`, positions itself bottom-right on tablet/desktop (`width >= 48rem`) and bottom-center on mobile, and animates enter/leave/move
- `UiToast` (`app/components/ui/Toast/UiToast.vue`) is the toast card: the component directly selects background and text tokens from the same semantic palettes as `UiAlert` (success green, info cyan, warning amber, error red). It has a leading type icon, title + description and an icon-only `close` button. The close button is transparent at rest and explicitly disables thematic coloring so its icon and interaction states always follow the toast's semantic palette. It auto-dismisses after its `duration` and pauses the countdown on hover/focus (resuming from the remaining time)
- Toast types are `success` | `info` | `warning` | `error`; the type picks the component's palette, icon and ARIA role (`alert` for errors, `status` otherwise). The title falls back to the global `toasts.<type>` locale key, the close button is labelled with `toasts.close`
- The toast layer uses `--z-toast` (above `--z-dialog`) and the `--transition__toast` token; the animation is disabled under `prefers-reduced-motion: reduce`

## Inline alerts

- Use `UiAlert` (`app/components/ui/Alert/UiAlert.vue`) for persistent contextual information, warnings, success confirmations or errors that must remain visible inside a page or form. Use a toast instead for transient feedback caused by a completed action
- `UiAlert` accepts arbitrary content through its default slot and supports `success`, `info`, `warning` and `error` variants; `info` is the default
- Every `UiAlert` surface has a permanent 2px border using its semantic palette's `border-focus` color; this does not force actual focus. Link hover/active backgrounds and the additional keyboard-focus outline retain their normal interaction behavior
- Without a destination, `UiAlert` is a block and its slot may contain links or other suitable content. Passing `to` makes the complete alert an internal link; passing `href` makes it an external link. A whole-alert link must not contain nested links, buttons or other interactive elements
