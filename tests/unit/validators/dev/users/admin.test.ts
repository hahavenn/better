/**
 * Development administrator account selection.
 *
 * @module-tag admin
 */
import { describe, expect, it } from "vitest";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import validate from "~~/shared/validators/dev/users/admin.js";

describe("development administrator selector", () => {
  it.each([
    {
      username: "developer",
    },
    {
      userId: USER_GROUP_IDS.ADMIN,
    },
  ])("accepts a single selector", (body) => {
    expect(validate(body)).toMatchObject({
      success: true,
      data: body,
    });
  });
  it.each([
    null,
    [],
    {},
    {
      username: "",
    },
    {
      userId: "invalid",
    },
    {
      username: "user",
      userId: USER_GROUP_IDS.ADMIN,
    },
    {
      username: "user",
      groups: [],
    },
  ])("rejects ambiguous, missing or invalid selectors", (body) => {
    expect(validate(body).success).toBe(false);
  });
});
