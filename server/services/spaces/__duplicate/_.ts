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

/**
 * Duplicate adapters per space type
 *
 * @description
 * Single registration point for space type duplication: a space type
 * with duplicate support adds one entry here (its adapter building the
 * per-type part of the create data) and the duplicate service picks it up by
 * type. A type without an entry has no duplicate support — duplicating such
 * a space fails with a fatal error
 */
const __spaceDuplicateAdapterMap: Partial<
  Record<SpaceType, SpaceDuplicateAdapter>
> = {
  [SPACE_TYPES.NOTES]: duplicateNotes,
};
export default __spaceDuplicateAdapterMap;
