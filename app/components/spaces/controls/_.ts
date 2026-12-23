import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceNotesControls from "./notes/index.vue";
import SpacePasswordsControls from "./passwords/index.vue";

/**
 * Space type-specific controls components registry
 *
 * @description
 * Maps space type to its controls UI component (rendered next to the
 * space delete button). A type without controls has no entry in this
 * map — absence of an entry is a valid state, not an error
 */
const __spaceControlsComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.PASSWORDS]: SpacePasswordsControls,
  [SPACE_TYPES.NOTES]: SpaceNotesControls,
};
export default __spaceControlsComponentMap;
