/**
 * Private profile DTO projection.
 *
 * @module-tag profile
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";

import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import toProfile from "~~/server/services/userProfiles/__toProfile.js";

describe("profile projection", () => {
  it("returns independent complete defaults for accounts without a row", () => {
    const first = toProfile(null);
    first.emails.push({
      label: null,
      value: "x",
    });
    expect(toProfile(null)).toEqual(DEFAULT_PROFILE);
  });
  it("omits persistence metadata and legacy empty values without mutating the row", () => {
    const row = {
      ...createBaseData(),
      emails: [
        {
          label: "Blank",
          value: " ",
        },
        {
          label: null,
          value: "arbitrary",
        },
      ],
      links: [
        {
          label: "Blank",
          value: "",
        },
      ],
      phones: [
        {
          label: null,
          value: "\n",
        },
      ],
      userId: "owner",
      createdAt: "2026-11-17T00:00:00.000Z",
      updatedAt: "2026-11-17T00:00:00.000Z",
    };
    expect(toProfile(row)).toEqual({
      ...createBaseData(),
      emails: [
        {
          label: null,
          value: "arbitrary",
        },
      ],
      links: [],
      phones: [],
    });
    expect(row.emails).toHaveLength(2);
  });
});
