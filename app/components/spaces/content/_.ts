import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceNotesContent from "./notes/index.vue";
import SpacePasswordsContent from "./passwords/index.vue";

/**
 * Space type-specific content components registry
 *
 * @description
 * Maps space type to its content UI component. A type without content
 * has no entry in this map — absence of an entry is a valid state, not an
 * error
 */
const __spaceContentComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.PASSWORDS]: SpacePasswordsContent,
  [SPACE_TYPES.NOTES]: SpaceNotesContent,
};
export default __spaceContentComponentMap;
