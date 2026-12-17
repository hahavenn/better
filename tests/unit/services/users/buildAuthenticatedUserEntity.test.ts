/**
 * Tests for auth.
 *
 * @module-tag admin
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import buildAuthenticatedUserEntity from "~~/server/services/users/__buildAuthenticatedUserEntity.js";

describe("users service buildAuthenticatedUserEntity", () => {
  it("returns only public identity and groups without sensitive db fields", () => {
    const user = {
      createdAt: "2026-09-01T00:00:00.000Z",
      id: "user-id",
      password: "hashed-password",
      sessionVersion: 1,
      updatedAt: "2026-09-01T00:00:00.000Z",
      username: "username",
    } as Parameters<typeof buildAuthenticatedUserEntity>[0];

    expect(buildAuthenticatedUserEntity(user, [])).toEqual({
      groups: [],
      id: "user-id",
      username: "username",
    });
  });
});
