import type { SpaceValuesGetterMap } from "~~/server/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.ts";

import NotesRepository from "./notes/index.ts";

const __spaceValuesGetterMap: SpaceValuesGetterMap = {
  [SPACE_TYPES.NOTES]: NotesRepository.getBySpaceId,
};
export default __spaceValuesGetterMap;
