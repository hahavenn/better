/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { describe, expect, it } from "vitest";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import hasAdminAccess from "~~/shared/helpers/userGroups/hasAdminAccess.js";

import GroupSchema from "~~/shared/schemas/userGroups/_.js";
import GroupIdsSchema from "~~/shared/schemas/userGroups/ids.js";

describe("administrative membership policy", () => {
  it("accepts any permitted membership and denies empty, unknown and display-name values", () => {
    expect(
      hasAdminAccess([
        "unknown",
        USER_GROUP_IDS.ADMIN,
      ]),
    ).toBe(true);
    expect(hasAdminAccess([])).toBe(false);
    expect(
      hasAdminAccess([
        "admin",
        "Administrators",
      ]),
    ).toBe(false);
  });
  it("validates group UUIDs and names without changing identity", () => {
    expect(
      GroupSchema.parse({
        id: USER_GROUP_IDS.ADMIN,
        name: " Renamed ",
      }),
    ).toEqual({
      id: USER_GROUP_IDS.ADMIN,
      name: "Renamed",
    });
    expect(GroupIdsSchema.parse([])).toEqual([]);
    expect(
      GroupIdsSchema.safeParse([
        "admin",
      ]).success,
    ).toBe(false);
    expect(
      GroupSchema.safeParse({
        id: USER_GROUP_IDS.ADMIN,
        name: " ",
      }).success,
    ).toBe(false);
  });
});
