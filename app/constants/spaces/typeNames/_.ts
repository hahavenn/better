import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import { SPACE_NOTES_TYPE_NAMES } from "./notes.js";
import { SPACE_PASSWORDS_TYPE_NAMES } from "./passwords.js";

/**
 * Space type display names per locale
 *
 * @description
 * `en` and `ru` are required so that adding a locale forces adding its
 * translation for every type; unknown locales fall back to `en`
 */
export type SpaceTypeNames = Record<string, string | undefined> & {
  en: string;
  ru: string;
};

/**
 * Space type names registry
 *
 * @description
 * Maps space type to its display names per locale. Unlike settings
 * registries, every type must have an entry here — a type without a name
 * cannot be presented to the user
 */
const __spaceTypeNameMap: Record<SpaceType, SpaceTypeNames> = {
  [SPACE_TYPES.PASSWORDS]: SPACE_PASSWORDS_TYPE_NAMES,
  [SPACE_TYPES.NOTES]: SPACE_NOTES_TYPE_NAMES,
};
export default __spaceTypeNameMap;
