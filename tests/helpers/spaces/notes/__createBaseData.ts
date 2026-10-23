import type {
  SpaceDataToCreate,
  SpacePerTypeDataToCreate,
} from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";

import __createCommonData from "../__createBaseData.js";

type NotesPerTypeDataToCreate = Extract<
  SpacePerTypeDataToCreate,
  {
    type: typeof SPACE_TYPES.NOTES;
  }
>;
type NotesSpaceDataToCreate = Omit<
  SpaceDataToCreate,
  "settings" | "type" | "values"
> &
  NotesPerTypeDataToCreate;

/**
 * Create valid Notes space data with default values.
 *
 * @param userId - User id to set in the common space data
 * @param overrides - Optional overrides for Notes space data
 * @return Complete Notes space creation data
 */
export default function (
  userId: string,
  overrides?: Partial<NotesSpaceDataToCreate>,
): NotesSpaceDataToCreate {
  return {
    ...__createCommonData(userId),
    settings: SpacesNotesSettingsHelper.createBaseData(),
    type: SPACE_TYPES.NOTES,
    values: [],
    ...overrides,
  };
}
