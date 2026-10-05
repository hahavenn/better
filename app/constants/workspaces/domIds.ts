/**
 * DOM element ids shared between workspace components
 *
 * @description
 * The tab panel id is referenced by `aria-controls` of every tab in
 * `WorkspacesTabList.vue` and rendered by `ActiveWorkspace.vue`; tab ids
 * are referenced by the panel's `aria-labelledby`
 */
export const WORKSPACE_PANEL_ID = "workspace-panel";
export const ADD_NOTE_CONTROL_ID = "add-note-control";

/**
 * Builds the DOM id of a workspace tab
 *
 * @param workspaceId - Id of the workspace whose tab id to build
 *
 * @return DOM id of the workspace tab, referenced by the panel's `aria-labelledby`
 */
export const workspaceTabId = (workspaceId: string) =>
  `workspace-tab-${workspaceId}`;
