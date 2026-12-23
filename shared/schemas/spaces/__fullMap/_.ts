import type { SpaceTypeSchemaMap } from "~~/shared/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesFullSchema from "./notes.js";
import PasswordsFull from "./passwords.js";

const __spaceFullSchemaMap = {
  [SPACE_TYPES.PASSWORDS]: PasswordsFull,
  [SPACE_TYPES.NOTES]: SpacesNotesFullSchema,
} satisfies SpaceTypeSchemaMap;
export default __spaceFullSchemaMap;
