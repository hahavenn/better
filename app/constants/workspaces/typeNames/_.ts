import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import { WORKSPACE_NOTES_TYPE_NAMES } from "./notes.js";

/**
 * Workspace type display names per locale
 *
 * @description
 * `en` and `ru` are required so that adding a locale forces adding its
 * translation for every type; unknown locales fall back to `en`
 */
export type WorkspaceTypeNames = Record<string, string | undefined> & {
  en: string;
  ru: string;
};

/**
 * Workspace type names registry
 *
 * @description
 * Maps workspace type to its display names per locale. Unlike settings
 * registries, every type must have an entry here — a type without a name
 * cannot be presented to the user
 */
const __workspaceTypeNameMap: Record<WorkspaceType, WorkspaceTypeNames> = {
  [WORKSPACE_TYPES.NOTES]: WORKSPACE_NOTES_TYPE_NAMES,
};
export default __workspaceTypeNameMap;
