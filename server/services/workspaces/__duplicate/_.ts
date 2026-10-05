import type {
  WorkspaceFull,
  WorkspacePerTypeDataToCreate,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import duplicateNotes from "./notes.js";

/**
 * Workspace type duplicate adapter
 *
 * @description
 * Builds the per-type part (`type`, `settings`, `values`) of the duplicate
 * create data from the full original workspace
 */
type WorkspaceDuplicateAdapter = (
  original: WorkspaceFull,
) => WorkspacePerTypeDataToCreate;

/**
 * Duplicate adapters per workspace type
 *
 * @description
 * Single registration point for workspace type duplication: a workspace type
 * with duplicate support adds one entry here (its adapter building the
 * per-type part of the create data) and the duplicate service picks it up by
 * type. A type without an entry has no duplicate support — duplicating such
 * a workspace fails with a fatal error
 */
const __workspaceDuplicateAdapterMap: Partial<
  Record<WorkspaceType, WorkspaceDuplicateAdapter>
> = {
  [WORKSPACE_TYPES.NOTES]: duplicateNotes,
};
export default __workspaceDuplicateAdapterMap;
