/**
 * Extract type-specific settings from a settings row
 *
 * @description
 * Settings rows are stored with `spaceId` as the primary key - it is a
 * service column, not a part of the space's settings in API responses.
 * Every other settings field is returned as is, so adding a new setting
 * requires no changes in the calling services
 *
 * @param settings settings row of a space type
 * @return settings fields to merge into the space's `settings` key
 */
export default function <
  T extends {
    spaceId?: unknown;
  },
>(settings: T): Omit<T, "spaceId"> {
  const { spaceId: _spaceId, ...settingsFields } = settings;
  return settingsFields;
}
