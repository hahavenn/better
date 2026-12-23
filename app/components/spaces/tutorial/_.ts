import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import NotesTutorial from "./notes/index.vue";
import SpacePasswordsTutorial from "./passwords/index.vue";

/**
 * Optional space type tutorial providers registry
 *
 * @description
 * A registered provider owns only type-specific steps. `SpaceTutorial`
 * supplies common steps and all lifecycle/persistence behavior
 */
const __spaceTutorialComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.PASSWORDS]: SpacePasswordsTutorial,
  [SPACE_TYPES.NOTES]: NotesTutorial,
};
export default __spaceTutorialComponentMap;
