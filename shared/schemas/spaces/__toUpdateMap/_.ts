import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesSettingsToUpdateSchema from "./notes.ts";

const __spaceToUpdateSettingsSchemaMap = {
  [SPACE_TYPES.NOTES]: SpacesNotesSettingsToUpdateSchema,
};
export default __spaceToUpdateSettingsSchemaMap;
