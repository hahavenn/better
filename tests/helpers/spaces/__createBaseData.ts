import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/spaces/baseSettings.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

export type SpaceCommonDataToCreate = Omit<
  SpaceDataToCreate,
  "settings" | "type" | "values"
>;

/**
 * Create common space data with default values
 *
 * Defaults:
 * - `baseSettings` = `{ pinned: false }` (default base space settings)
 * - `createdAt` = `"2026-04-26T15:49:30.472Z"`
 * - `description` = generated unique string
 * - `id` = `null`
 * - `name` = generated unique string
 * - `updatedAt` = `"2026-04-26T15:49:30.472Z"`
 *
 * @param userId - User id to set in the space data
 * @param overrides - Optional overrides for common default values
 * @return Common space creation fields without type-owned data
 */
export default function (
  userId: string,
  overrides?: Partial<SpaceCommonDataToCreate>,
): SpaceCommonDataToCreate {
  return {
    baseSettings: {
      ...DEFAULT_BASE_SETTINGS,
    },
    createdAt: "2026-04-26T15:49:30.472Z",
    description: ApiHelper.generate(),
    id: null,
    name: ApiHelper.generate(),
    updatedAt: "2026-04-26T15:49:30.472Z",
    userId,
    ...overrides,
  };
}
