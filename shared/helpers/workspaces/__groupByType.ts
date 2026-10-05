import type {
  WorkspaceDataToCreate,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.js";

/**
 * Group provided array of workspaces by types
 *
 * @param workspaces workspaces to group
 *
 * @returns object with keys, that equal unique workspace's types. Every property is array of workspaces with similar type
 */
export default function (workspaces: WorkspaceDataToCreate[]) {
  const grouped: Partial<Record<WorkspaceType, typeof workspaces>> = {};

  for (const w of workspaces) {
    if (w.type in grouped) {
      grouped[w.type]?.push(w);
    } else {
      grouped[w.type] = [
        w,
      ];
    }
  }

  return grouped;
}
