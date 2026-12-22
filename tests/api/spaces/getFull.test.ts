/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeAll, describe, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(SPACES_ENDPOINTS.GET_FULL.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const { Cookie: c, user } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    Cookie = c;
    userId = user.id;
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
        {
          method: "GET",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId),
        {
          headers: {
            Cookie: foreignCookie,
          },
          method: "GET",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });
  });

  describe("other", () => {
    it("should return full space with empty values", async ({ expect }) => {
      const toCreate = SpacesHelper.notes.createBaseData(userId);

      const { data: createBody, status: createStatus } =
        await SpacesHelper.create(
          [
            toCreate,
          ],
          Cookie,
        );
      expect(createStatus).toBe(201);

      const spaceId = createBody.success[0]?.id;
      if (!spaceId) {
        throw new Error("Space not created");
      }

      const { status, space } = await SpacesHelper.getById(Cookie, spaceId);
      expect(status).toBe(200);
      expect(space.baseSettings).toStrictEqual({
        deleteRequiresPassword: false,
        pinned: false,
      });
      SpacesHelper.expectToMatch(toCreate, space);

      expect(space.values).toHaveLength(0);
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL("invalid_id"),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });
  });
});
