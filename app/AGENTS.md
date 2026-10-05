# AGENTS.md

Frontend guidelines. These rules apply to the `app/` directory and complement the root `AGENTS.md` — cross-cutting rules (imports, naming, JSDoc, timestamps, entity key ordering, verification, restrictions) live there and apply here as well.

## app/assets/ (global CSS & design tokens)

- `app/assets/main.css` — single entry point, registered in `nuxt.config.ts` (`css: ["~/assets/main.css"]`). It `@import`s all token files (`transitions/index.css`, `sizes/index.css`, `colors/_.css`, `text/index.css`) and holds global styles: base typography (font size/line-height driven by `--fs`), root layout for `#__better` (the root id set via `nuxt.config.ts` `app.rootAttrs`), the `.a11y_visible` utility (element visible only in a11y tree), and z-index / header-size variables.
- `app/assets/colors/` — color tokens, each defined with light values and overridden inside `@media (prefers-color-scheme: dark)` (dark mode relies on `prefers-color-scheme`, not a manual class):
  - `colors/_.css` — entry point of the folder, imports `palettes.css`, `status.css` and `toast.css`
  - `colors/palettes.css` — palettes named `--plt-<palette>-<role>-<state>`: palettes are `red`, `vermilion`, `orange`, `amber`, `yellow`, `chartreuse`, `green`, `lime`, `cyan`, `azure`, `blue`, `indigo`, `violet`, `magenta`, `neutral`; roles are `border`, `bg`, `text`, `icon`; states are `default`, `hover`, `active`, `focus`, `disabled` (e.g. `--plt-neutral-bg-hover`). `--plt-<palette>-icon-default` references the palette's `text-default`
  - `colors/status.css` — semantic status colors `--status-error`, `--status-warning`, `--status-success`
  - `colors/toast.css` — toast notification backgrounds `--toast-<type>-bg` (`success`, `info`, `warning`, `error`), with dark-scheme overrides
- `app/assets/sizes/` — spacing scale `--s-<n>` (rem values with px equivalents as comments, e.g. `--s-8: 1rem`), plus `outline.css` (`--outline-1`) and `borderRadius.css` (`--br-1`)
- `app/assets/text/` — typography: heading sizes (h1–h6, `--fs` per level with narrow-screen media queries), `.text_small`, `.text_link`
- `app/assets/transitions/` — transition tokens (e.g. `--transition__0`)
- `app/assets/loading/` — shared loading visuals: the `.loading_outline` class (a moving gradient ring drawn by a masked pseudo-element, plus `cursor: wait`), the 12 `.loading_gradient-<n>` color-pair modifiers, the `.loading_spinner` class (continuous rotation for a loader icon, e.g. the `progress_activity` icon of `UiButton` / `UiInput`) and the `@property --loader-angle` / `@keyframes` they animate. The outline is used by `UiContainer` only; the variant numbers are mirrored by `LOADING_GRADIENT_TYPES` in `app/constants/loading/gradientTypes.ts`

Always reuse the existing CSS variables/tokens instead of hardcoding color, size or transition values.

## app/components/workspaces/content/ (type-specific workspace content)

- `content/_.ts` — registry mapping workspace type to its content component (the same pattern as `app/components/workspaces/settings/_.ts` for settings UI). `ActiveWorkspace.vue` renders the mapped component via `<component :is>` after the base fields (name, description, delete button); a type without an entry renders nothing
- `content/<type>/` — per-type content: `index.vue` is the content component for a workspace type (e.g. `notes/index.vue`). It loads the full workspace via `workspacesStore.getFull` on mount and on active workspace id change, computes type-specific derived values (e.g. progress over completable note values) and provides a `refresh` function to its children via injection keys from `provideInject.ts`; siblings are the per-type building blocks (e.g. `notes/Note.vue` — note card with a values accordion and a value-adding form, `notes/NoteValue.vue` — a single note value rendered as a checkbox or plain text depending on `canBeComplete`) and state composables shared with the type's other components (e.g. `notes/state.ts` — `useNotesContentState`, the "add note" mode shared between the content list and the type's controls button)

## app/components/workspaces/controls/ (type-specific workspace controls)

- `controls/_.ts` — registry mapping workspace type to its controls component (rendered in the workspace header next to the delete button; the same registry pattern as `content/_.ts` and `settings/_.ts`). A type without controls has no entry — `ActiveWorkspace.vue` renders nothing via `<component :is>`
- `controls/<type>/index.vue` — per-type controls component (e.g. `notes/index.vue` — the "Add note" button toggling the shared content state from `content/<type>/state.ts`)

## app/components/workspaces/more/ (type-specific "more" dropdown options)

- `more/_.ts` — registry mapping workspace type to its options component rendered inside the common "more" dropdown in `ActiveWorkspace.vue` (the same registry pattern as `content/_.ts` and `settings/_.ts`). A type without options has no entry — the dropdown renders nothing via `<component :is>`; the dropdown itself is always shown (functionality is filled per-type over time)
- `more/<type>/index.vue` — per-type options component (e.g. `notes/index.vue` — the "Progress bar" checkbox toggling the type's settings via the workspaces PATCH endpoint)

## Frontend API requests

- On the frontend, all requests to the API use `safeFetch` (`app/utils/fetch/safeFetch.js`, imported as `~/utils/fetch/safeFetch.js`) — never `$fetch` directly.
- `safeFetch` is a wrapper around `$fetch` that **never throws** on error responses and automatically retries the request (up to 3 times) when the server responds with 503.
- It returns a result object instead of throwing:
  - success — `{ ok: true, data }` where `data` is the response body (`undefined` by default for endpoints that return no body, e.g. 204 — pass the expected type explicitly via `safeFetch<SomeResponse>(...)`)
  - failure — `{ ok: false, error: { code, message } }` where `code` is a numeric HTTP status (`0` when unavailable, e.g. network failure) and `message` is `null` when the error has no meaningful message
- Handle both branches explicitly (`if (result.ok) { ... } else { ... }`) instead of wrapping calls in `try`/`catch`.
- A control that triggers an API request and stays on screen while it runs must report the in-flight state: a `UiButton` (or a component wrapping it) rendering the request switches to `isLoading` — spinner, native `disabled`, `wait` cursor, `aria-busy` (see `app/components/ui/Button/readme.md`) — and its handler exits early while a request is already in flight, so a repeated click cannot start a second one. The exception is requests the user does not wait for (debounced autosave, background refetch), where a loader would only flicker
- A request that updates a whole region (workspace area, list, panel) must not be tracked with a local `isLoading` flag in the component — mark the nearest `UiContainer` through `useContainerLoading` (`app/composables/useContainerLoading.ts`), whose gradient outline shows that the region is being updated. Register the operation with `track` (released in `finally`) or manually with `start`; operations are counted, so overlapping requests keep the outline until the last one finishes. The default `blocking: true` also blocks the region content (`inert`, `wait` cursor); pass `blocking: false` for background requests the user does not wait for (see `app/components/ui/Container/readme.md`)

## Frontend navigation

- A control that starts a navigation (`navigateTo`, a redirect after a request, e.g. logout) must report the in-flight state while the transition is being resolved — a `UiButton` (or a component wrapping it) switches to `isLoading`; a non-button control (e.g. `UiSwitcherSlash`) is blocked via its `disabled` prop. The transition is not instant, so without the flag the control looks unresponsive and a repeated click can start the navigation twice
- The handler exits early while a navigation is already in flight. The flag is **not** reset on success: the page is left right after, and the control unmounts (a request that ends with a navigation keeps the same flag through the redirect — no separate flag is needed)

## Components

- Vue components (`.vue` files) must not export anything — no exported types, constants or functions
- A component's own types (its props, emit payloads, unions used by them, the provide/inject contract) live in a `types.ts` file next to the component — e.g. `app/components/ui/Button/types.ts` declares `UiButtonProps`, which both `UiButton.vue` and its `provideInject.ts` import from `./types`. Name them after the component: `UiButtonProps`, `UiDialogRole`, `UiContainerLoading`
- Such a `types.ts` is the home of *that* component's types, and other components may import from it (e.g. `UiSelectOption` from `app/components/ui/Select/types.ts` is used by `WorkspacesTabList.vue`). A type not owned by a single component — shared across several of them, or needed on both client and server — belongs in `app/types/` (frontend) or `shared/types/` (both client and server) instead
- Trivial types not referenced outside the component (e.g. a union used only in a local `defineProps` / `defineEmits`) may be declared inline directly in it

## Reactivity

- Use `shallowRef` instead of `ref` whenever deep reactivity tracking of the value's nested properties is not needed (primitives, objects that are replaced wholesale, DOM elements, etc.); use `ref` only when nested reactive mutation tracking is actually required

## State management (Pinia vs composables)

- Shared app state lives in Pinia stores (`app/stores/<domain>/`) — never in module-level variables of composables (such state leaks between SSR requests and is invisible to devtools)
- Composables (`app/composables/`) must be stateless selectors/helpers: they may compute derived values from stores (e.g. `useActiveWorkspace` joins the active id from `useActiveWorkspaceStore` with the workspaces list from the workspaces store) but must not own state
- Stores within one domain folder must not import each other in a way that creates cycles: a sub-store (e.g. `active.ts`) holds only its own state; cross-store composition happens in the parent store (`index.ts`) or in a composable — `noImportCycles` enforces this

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
  - `app/components/ui/ConfirmDialog/UiConfirmDialog.vue` — wrapper over `UiDialog` for confirmations: `title`, `description`, `confirmLabel`, `cancelLabel`, `danger` (red palette for destructive actions). Emits `confirm` (the dialog stays open — close it via the model after the action finishes) and `cancel`
- Use `UiConfirmDialog` for destructive / irreversible actions so the user explicitly confirms them

## Toasts (notifications)

- Toast state lives in the Pinia store `app/stores/toasts/` (`useToastsStore`): it holds the queue, generates ids and resolves the default `duration` (5000 ms). Show and dismiss toasts through the stateless `useToast` composable (`app/composables/useToast.ts`) — never keep toast state in a component or composable
- `UiToastHost` (`app/components/ui/Toast/UiToastHost.vue`) is mounted once in `app/app.vue`; it renders at most **3** toasts at a time (the rest wait in the store queue), teleports to `body`, positions itself bottom-right on desktop and bottom-center on mobile/tablet, and animates enter/leave/move
- `UiToast` (`app/components/ui/Toast/UiToast.vue`) is the toast card: a solid background per type (its own `--toast-<type>-bg` colors), neutral-palette icon and text, a leading type icon, title + description and an icon-only `close` button. It auto-dismisses after its `duration` and pauses the countdown on hover/focus (resuming from the remaining time)
- Toast types are `success` | `info` | `warning` | `error`; the type picks the background (`--toast-<type>-bg`), the icon and the ARIA role (`alert` for errors, `status` otherwise). The title falls back to the global `toasts.<type>` locale key, the close button is labelled with `toasts.close`
- The toast layer uses `--z-toast` (above `--z-dialog`) and the `--transition__toast` token; the animation is disabled under `prefers-reduced-motion: reduce`
