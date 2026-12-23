import type { SpaceCreationSchemaMap } from "~~/shared/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesToCreateSchema from "./notes.js";
import PasswordsCreate from "./passwords.js";

const __spaceToCreateSchemaMap = {
  [SPACE_TYPES.PASSWORDS]: PasswordsCreate,
  [SPACE_TYPES.NOTES]: SpacesNotesToCreateSchema,
} satisfies SpaceCreationSchemaMap;
export default __spaceToCreateSchemaMap;
