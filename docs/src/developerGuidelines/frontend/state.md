# Frontend state

Shared mutable application state belongs in Pinia. Composables combine stores, expose derived state, or package reusable behavior; they do not normally create module-level application state.

[[toc]]

## Pinia stores

Place stores under `app/stores/<domain>/` and give each store one clear responsibility. A sub-store should own only its state; composition across stores belongs in a parent store or a stateless composable so imports do not form cycles.

Stores may also own domain request actions. Components call these actions and decide how the operation affects local UI, focus, dialogs, and loading indicators. Successful store actions update state only when that state is part of the store's declared responsibility.

Pinia state is SSR-safe because it is scoped to the application instance. Do not use ordinary module variables for user, session, or domain data: they are invisible to devtools and may leak between server-rendering requests.

## Composables

A selector composable can join multiple stores without duplicating their data. For example, `useActiveWorkspace()` combines the active workspace ID with the workspace list and currently loaded full workspace.

Behavior composables can own state scoped to each invocation, such as a drag-and-drop interaction or loading controller. They may inject state owned by an ancestor component or return computed views over stores.

## Feature-local exceptions

Module-level reactive state is allowed only for deliberately feature-local UI state that must be shared by sibling component branches and is explicitly reset when its feature context changes. It must never contain user data, server data, or state expected to be isolated between SSR requests.

`useNotesContentState()` is the current exception: the Notes controls, options, and content components share add-note and drag-mode flags, and the content component resets both flags when the active workspace changes. This exception is documented with the feature in [Notes frontend](../../entities/workspaces/notes/frontend.md).

## Reactivity

Use `shallowRef` for primitives and objects that are replaced as a whole. Use `ref` only when consumers rely on deep reactive mutation of nested properties. Prefer computed state over manually synchronized copies when a value can be derived from existing sources.

State exposed for reading should normally use computed values or readonly interfaces, while changes go through explicit store actions or component handlers.
