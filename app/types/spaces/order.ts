import type { SpaceBase } from "~~/shared/types/spaces/core";

/**
 * Space order group: pinned spaces or regular (unpinned) ones
 */
export type SpaceOrderGroup = "pinned" | "regular";

/**
 * Display order of space tabs, stored in localStorage
 *
 * @description
 * Ids of pinned and regular spaces in their display order. The groups
 * never mix in rendering: pinned spaces go first, then the divider, then
 * regular ones. The order is user-defined (drag & drop / keyboard) and
 * reconciled with the actual spaces list when it changes
 */
export type SpacesOrder = {
  [K in SpaceOrderGroup]: SpaceBase["id"][];
};
