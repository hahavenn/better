import type { SPACE_TYPE_CAPABILITIES } from "~~/shared/constants/spaces/capabilities.js";
import type {
  SpaceFull,
  SpacePerTypeDataToCreate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import duplicateNotes from "./notes.js";

/**
 * Space type duplicate adapter
 *
 * @description
 * Builds the per-type part (`type`, `settings`, `values`) of the duplicate
 * create data from the full original space
 */
type SpaceDuplicateAdapter = (original: SpaceFull) => SpacePerTypeDataToCreate;

type SpaceDuplicateAdapterMap = {
  [Type in SpaceType]: (typeof SPACE_TYPE_CAPABILITIES)[Type]["duplicate"] extends true
    ? SpaceDuplicateAdapter
    : null;
};

/**
 * Duplicate adapters per space type
 *
 * @description
 * Single registration point for space type duplication: a space type
 * with duplicate support must register its adapter building the per-type
 * create data. A type declaring duplicate: false must register null.
 * Applicability comes from the shared capabilities registry; a missing
 * required adapter is a configuration error, not an unsupported operation.
 */
const __spaceDuplicateAdapterMap: SpaceDuplicateAdapterMap = {
  [SPACE_TYPES.PASSWORDS]: null,
  [SPACE_TYPES.NOTES]: duplicateNotes,
};
export default __spaceDuplicateAdapterMap;
