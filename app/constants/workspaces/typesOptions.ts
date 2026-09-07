import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

export type WorkspaceTypeOption = {
  /**
   * Workspace type from `WORKSPACE_TYPES`
   */
  type: WorkspaceType;

  /**
   * Translated workspace type name to display to user
   */
  name: string;
};

/**
 * Builds the list of workspace types with translated names
 *
 * @description
 * A function instead of a plain constant because names are translated
 * with i18n, which is only available in an app context
 *
 * @param t - Translate function, e.g. the one returned by `useI18n()`
 */
export default (t: (key: string) => string): WorkspaceTypeOption[] =>
  Object.values(WORKSPACE_TYPES).map((type) => ({
    type,
    name: t(`workspaces.types.${type}`),
  }));
