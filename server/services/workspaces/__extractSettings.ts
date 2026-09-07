/**
 * Extract type-specific settings from a settings row
 *
 * @description
 * Settings rows are stored with `workspaceId` as the primary key - it is a
 * service column, not a part of the workspace's settings in API responses.
 * Every other settings field is returned as is, so adding a new setting
 * requires no changes in the calling services
 *
 * @param settings settings row of a workspace type
 * @return settings fields to merge into the workspace's `settings` key
 */
export default function <
  T extends {
    workspaceId?: unknown;
  },
>(settings: T): Omit<T, "workspaceId"> {
  const { workspaceId: _workspaceId, ...settingsFields } = settings;
  return settingsFields;
}
