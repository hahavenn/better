# Frontend state

Shared mutable application state belongs in Pinia. Composables combine stores, expose derived state, package reusable behavior, or own state scoped to one invocation; they never create an implicit shared singleton through module-level refs.

[[toc]]

## Pinia stores

Place stores under `app/stores/<domain>/` and give each store one clear responsibility. A sub-store should own only its state; composition across stores belongs in a parent store or a selector composable so imports do not form cycles.

Stores may also own domain request actions. Components call these actions and decide how the operation affects local UI, focus, dialogs, and loading indicators. Successful store actions update state only when that state is part of the store's declared responsibility.

Pinia state is SSR-safe because it is scoped to the application instance. Do not use ordinary module variables for user, session, or domain data: they are invisible to devtools and may leak between server-rendering requests.

When persisted user state affects the initial HTML or CSS behavior, load it into Pinia during SSR and render the derived attribute or markup in the server response. The client then hydrates the same store state instead of first rendering a default and visibly switching after a request. User settings use this pattern for the root disabled-animation attribute; until an authenticated user's initial request succeeds, the application uses the conservative no-motion state.

Pinia is also appropriate for temporary UI modes when independent sibling branches must read and change the same value. Such a store remains separate from server entity state and exposes an explicit reset when its feature context changes.

## Composables

A selector composable can join multiple stores without duplicating their data. For example, `useActiveSpace()` combines the active space ID with the space list and currently loaded full space.

Behavior composables can own state scoped to each invocation, such as a drag-and-drop interaction or loading controller. They may inject state owned by an ancestor component or return computed views over stores.

## Choosing state ownership

| Mechanism            | Use when                                                                                | Lifetime                                                               |
| -------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Component-local ref  | One component instance owns an edit mode, dialog, input, or local loading state.        | Mount to unmount.                                                      |
| Composable-local ref | Each invocation needs its own reusable interaction state.                               | The consumer scope of that invocation.                                 |
| Provide/inject       | One ancestor owns context consumed by its descendant tree.                              | Provider mount to unmount.                                             |
| Pinia store          | Multiple independent or sibling branches share mutable application or feature UI state. | Current application instance, with explicit domain reset where needed. |

A composable is a way to organize Vue logic, not a separate storage lifetime. A ref declared inside the composable function is local to each invocation; a ref declared at module scope is shared by every invocation and behaves like an implicit store without Pinia's lifecycle, SSR isolation, or devtools visibility. Do not use the latter pattern.

The Notes controls, options, content, and note cards are sibling branches rendered by the common space shell. Their add-note and drag modes therefore live in `useNotesUiStore`, while descendant-only refresh and drag-and-drop context remains in provide/inject. See [Notes frontend](../../entities/spaces/notes/frontend.md).

## Reactivity

Use `shallowRef` for primitives and objects that are replaced as a whole. Use `ref` only when consumers rely on deep reactive mutation of nested properties. Prefer computed state over manually synchronized copies when a value can be derived from existing sources.

State exposed for reading should normally use computed values or readonly interfaces, while changes go through explicit store actions or component handlers.
