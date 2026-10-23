import { SPACE_TYPES } from "~~/shared/constants/spaces/types.ts";

import NotesRepository from "./notes/index.ts";

export default {
  [SPACE_TYPES.NOTES]: NotesRepository.getBySpaceId,
};
