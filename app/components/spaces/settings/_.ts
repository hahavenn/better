import type { Component } from "vue";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceNotesSettings from "./notes/index.vue";

/**
 * Space type-specific settings components registry
 *
 * @description
 * Maps space type to its settings UI component. A type without settings
 * has no entry in this map — absence of an entry is a valid state, not an
 * error
 */
const __spaceSettingsComponentMap: Partial<Record<SpaceType, Component>> = {
  [SPACE_TYPES.NOTES]: SpaceNotesSettings,
};
export default __spaceSettingsComponentMap;
