import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import PasswordsInfo from "./passwords/index.vue";

/**
 * Optional type-specific information shown beside the space timestamps.
 */
const __spaceInformationComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.PASSWORDS]: PasswordsInfo,
};

export default __spaceInformationComponentMap;
