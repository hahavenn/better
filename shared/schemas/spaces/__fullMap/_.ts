import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesFullSchema from "./notes.js";

const __spaceFullSchemaMap = {
  [SPACE_TYPES.NOTES]: SpacesNotesFullSchema,
};
export default __spaceFullSchemaMap;
