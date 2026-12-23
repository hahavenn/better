import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceNotesSettings from "./notes/index.vue";
import SpacePasswordsSettings from "./passwords/index.vue";

/**
 * Register optional type-specific forms for space creation.
 *
 * @description
 * A form may edit persisted settings or prepare initial values for a type with
 * null settings. Types without a form omit the registry entry.
 */
const __spaceSettingsComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.PASSWORDS]: SpacePasswordsSettings,
  [SPACE_TYPES.NOTES]: SpaceNotesSettings,
};
export default __spaceSettingsComponentMap;
