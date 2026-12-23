import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceNotesMore from "./notes/index.vue";
import SpacePasswordsMore from "./passwords/index.vue";

/**
 * Space type-specific "more" dropdown options components registry
 *
 * @description
 * Maps space type to its options UI component rendered inside the
 * space "more" dropdown (rendered in the space header). A type
 * without options has no entry in this map — absence of an entry is a
 * valid state, not an error; the dropdown renders nothing via
 * `<component :is>`
 */
const __spaceMoreComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.PASSWORDS]: SpacePasswordsMore,
  [SPACE_TYPES.NOTES]: SpaceNotesMore,
};
export default __spaceMoreComponentMap;
