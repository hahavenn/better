import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

import __workspaceTypeNameMap from "./typeNames/_.ts";

export type WorkspaceTypeOption = {
  /**
   * Workspace type from `WORKSPACE_TYPES`
   */
  type: WorkspaceType;

  /**
   * Workspace type name in the requested locale to display to user
   */
  name: string;
};

/**
 * Builds the list of workspace types with names in the requested locale
 *
 * @description
 * Names come from the per-type names registry instead of the global i18n
 * json files — each type's package owns its name. Unknown locales fall back
 * to `en`
 *
 * @param locale - current locale code, e.g. from `useI18n().locale.value`
 */
export default (locale: string): WorkspaceTypeOption[] =>
  Object.values(WORKSPACE_TYPES).map((type) => {
    const typeNames = __workspaceTypeNameMap[type];

    return {
      type,
      name: typeNames[locale] ?? typeNames.en,
    };
  });
