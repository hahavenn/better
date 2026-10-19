# Workspace frontend

The workspace frontend separates collection state, active selection, local display order, common workspace UI, and type-specific UI. Common components operate on `WorkspaceBase`; a type content component loads and consumes `WorkspaceFull` when its nested settings and values are needed.

[[toc]]

## Data flow

```text
workspace API
     ↓
useWorkspacesStore ───── workspace list + one full workspace
     │                              │
     │                    useActiveWorkspaceStore
     │                         active ID
     └──────────────┬───────────────┘
                    ↓
           useActiveWorkspace()
                    ↓
            ActiveWorkspace.vue
                    ↓
       type component registries
```

`useActiveWorkspace()` returns the loaded full workspace when its ID matches the active ID. Otherwise it falls back to the matching base item from the list. Consumers that require type settings or values use a type-specific narrowing composable, such as `useNotesFullWorkspace()`.

## Common components

| Component | Responsibility |
| --- | --- |
| `WorkspacesTabList.vue` | Renders desktop tabs or a mobile select, switches the active workspace, groups pinned and regular workspaces, and coordinates pointer and keyboard reordering. |
| `ActiveWorkspace.vue` | Renders common name and description editing, pinning, fullscreen mode, duplication, deletion, and the registered type controls, options, and content. |
| `CreateWorkspace.vue` | Collects common fields, base settings, type, and type settings; creates the workspace, refreshes the list, and selects the created entity. |
| `WorkspaceBaseOptions.vue` | Edits the shared `baseSettings` model, currently `pinned`. |
| `WorkspaceOptions.vue` | Selects the type settings component and initializes the model from the type's shared defaults. |
| `WorkspacesActions.vue` | Exposes collection-level actions, currently a link to workspace creation. |
| `EmptyWorkspace.vue` | Displays the empty state and links to workspace creation when no workspace exists. |

Common components live in [`app/components/workspaces/`](https://github.com/hahavenn/better/tree/main/app/components/workspaces).

## Workspace creation route

Workspace creation lives on the localized `/create` page rather than in a temporary mode of the home page. Both the collection action and the empty state link to this route. The route middleware requires an authenticated session and carries the attempted create route through authorization as `backUrl`.

The page owns success navigation: a successful `created` event navigates home. It does not render a dedicated Back control or move focus when mounted. `CreateWorkspace.vue` continues to own field state, validation, the create request, list refresh, error recovery, and activation of the created workspace. A failed request therefore leaves the route and entered values unchanged.

The optional `type` query parameter supplies the form's initial workspace type when it exactly matches a registered type. It does not lock the select, and invalid or repeated values are ignored. The page owns query parsing and passes the result to `CreateWorkspace.vue`, so the reusable form does not depend on route state.

`useWorkspaceCreationStore` can carry temporary type-specific work across an in-app navigation. It stores either a generic `{ type, values }` preset or a mutually exclusive opaque post-creation action `{ type, data }`; the common store does not know how either type-owned payload is built or interpreted. `CreateWorkspace.vue` includes preset values only while the selected type matches the preset type. After creation, the page selects a registered type component only when the created type matches the action type, keeps the form pending until that component emits completion, and then owns navigation. Changing the type excludes the preset or skips the post-action. Memory-only creation state is cleared after success, on route leave, logout, and session termination. Refresh therefore removes it while retaining an initial type encoded in the URL.

## Type component registries

Workspace types plug into five optional UI locations:

```text
ActiveWorkspace.vue
├── controls/_.ts  → header controls
├── more/_.ts      → options dropdown content
└── content/_.ts   → main workspace content

create.vue
├── CreateWorkspace.vue
│   └── settings/_.ts  → type settings form
└── creation/_.ts      → post-creation action
```

Each registry maps a workspace type to a component. Missing optional UI produces no output; common components do not branch on type-owned settings or values. See [How to add a new workspace type](../../developerGuidelines/howToAddWorkspaceType.md#9-implement-the-frontend) for the centralized implementation and registration rules.

## Stores

### Workspace data

[`useWorkspacesStore`](https://github.com/hahavenn/better/blob/main/app/stores/workspaces/index.ts) owns the workspace list and at most one loaded full workspace. It provides list and full fetches plus create, update, delete, and duplicate requests. A successful initial list fetch selects the most recently updated workspace.

The store does not optimistically rewrite every representation after a mutation. Feature components refetch the list or full entity when they need authoritative data.

### Active selection

[`useActiveWorkspaceStore`](https://github.com/hahavenn/better/blob/main/app/stores/workspaces/active.ts) owns only the active ID. Keeping selection separate avoids a store cycle; `useActiveWorkspace()` performs the join with workspace data.

### Display order

[`useWorkspacesOrderStore`](https://github.com/hahavenn/better/blob/main/app/stores/workspaces/order.ts) persists two ID arrays in local storage: `pinned` and `regular`. The server owns the `baseSettings.pinned` classification, while this client store owns the order within each group.

`useWorkspacesOrder()` reconciles stored IDs with the current list: it removes deleted workspaces, appends new ones, and moves IDs between groups when the server-side pinned state changes. An empty list before the first fetch does not erase stored order.

## Reordering and pinning

`useWorkspacesTabsDragAndDrop()` supports pointer drag-and-drop and keyboard reordering. Moving within a group changes only local order. Moving across the pinned/regular boundary also patches `baseSettings.pinned`; if that request fails, the local move is not allowed to become authoritative.

`WorkspacesTabList.vue` provides tab keyboard navigation and accessible selected state. `ActiveWorkspace.vue` and the tab list both expose pin controls backed by the same server setting and then refresh affected state.

## Loading and errors

Workspace stores use `useSafeFetch`, which returns explicit results and produces consistent localized error toasts. Components wrap region changes with `useContainerLoading`; initial loads and user-blocking changes may block the container, while background full-workspace refreshes use a non-blocking outline.

Local actions such as create, duplicate, or delete keep their triggering controls or dialogs in a loading state and guard against repeated calls. See [Frontend requests and loading](../../developerGuidelines/frontend/requests.md).

## Related documentation

- [Workspace lifecycle](./lifecycle.md) describes the matching server operations.
- [Workspace settings](./settings.md) describes base and type-specific settings.
- [Notes frontend](./notes/frontend.md) describes the current type implementation.
- [Frontend state](../../developerGuidelines/frontend/state.md) explains the general store and composable rules.
