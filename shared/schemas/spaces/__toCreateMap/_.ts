import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesToCreateSchema from "./notes.js";

const __spaceToCreateSchemaMap = {
  [SPACE_TYPES.NOTES]: SpacesNotesToCreateSchema,
};
export default __spaceToCreateSchemaMap;
