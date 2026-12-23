import type { SpaceValuesGetterMap } from "~~/server/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import NotesRepository from "./notes/index.js";
import PasswordsRepository from "./passwords/index.js";

/**
 * Select the values safe to include in the common full-space response.
 */
const __spaceValuesGetterMap: SpaceValuesGetterMap = {
  [SPACE_TYPES.PASSWORDS]: PasswordsRepository.getSummary,
  [SPACE_TYPES.NOTES]: NotesRepository.getBySpaceId,
};
export default __spaceValuesGetterMap;
