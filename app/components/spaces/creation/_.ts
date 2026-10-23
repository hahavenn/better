import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceNotesCreationPostAction from "./notes/index.vue";

/**
 * Space type-specific post-creation action component registry.
 *
 * @description
 * Maps a space type to the component that interprets and performs its
 * opaque post-creation action. Missing entries mean the type has no such
 * action.
 */
const __spaceCreationPostActionComponentMap = {
  [SPACE_TYPES.NOTES]: SpaceNotesCreationPostAction,
};
export default __spaceCreationPostActionComponentMap;
