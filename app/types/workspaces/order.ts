import type { WorkspaceBase } from "~~/shared/types/workspaces/core.ts";

/**
 * Workspace order group: pinned workspaces or regular (unpinned) ones
 */
export type WorkspaceOrderGroup = "pinned" | "regular";

/**
 * Display order of workspace tabs, stored in localStorage
 *
 * @description
 * Ids of pinned and regular workspaces in their display order. The groups
 * never mix in rendering: pinned workspaces go first, then the divider, then
 * regular ones. The order is user-defined (drag & drop / keyboard) and
 * reconciled with the actual workspaces list when it changes
 */
export type WorkspacesOrder = {
  [K in WorkspaceOrderGroup]: WorkspaceBase["id"][];
};
