/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeAll, describe, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesBaseSettingsHelper from "~~/tests/helpers/spaces/baseSettings/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(SPACES_ENDPOINTS.DELETE.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let password: string;
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    password = ApiHelper.generate();
    const { Cookie: c, user } = await UsersHelper.register({
      password,
      username: ApiHelper.generate(),
    });

    Cookie = c;
    userId = user.id;
  });

  describe("baseSettings", () => {
    it("should delete space base settings with the space (cascade)", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await SpacesHelper.delete(spaceId, Cookie);

      expect(response.status).toBe(204);

      await SpacesHelper.ensureNotInDb({
        id: spaceId,
      });
      await SpacesBaseSettingsHelper.ensureNotInDb(spaceId);
    });

    it("should keep space base settings when deletion fails", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await SpacesHelper.delete(spaceId, foreignCookie);

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      // The failed deletion leaves both the space and its base settings
      // in place
      const space = await SpacesHelper.getByIdFromDb(spaceId);
      expect(space.baseSettings.pinned).toBe(false);
    });

    it("should require a password for a protected space", async ({
      expect,
    }) => {
      const { data } = await SpacesHelper.create(
        [
          SpacesHelper.notes.createBaseData(userId, {
            baseSettings: {
              deleteRequiresPassword: true,
              pinned: false,
            },
          }),
        ],
        Cookie,
      );
      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("Protected space not created");
      }

      const response = await SpacesHelper.delete(spaceId, Cookie);

      expect(response.status).toBe(422);
      await expect(SpacesHelper.getByIdFromDb(spaceId)).resolves.toBeDefined();
    });

    it("should keep a protected space after an incorrect password", async ({
      expect,
    }) => {
      const { data } = await SpacesHelper.create(
        [
          SpacesHelper.notes.createBaseData(userId, {
            baseSettings: {
              deleteRequiresPassword: true,
              pinned: false,
            },
          }),
        ],
        Cookie,
      );
      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("Protected space not created");
      }
      const before = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.delete(spaceId, Cookie, {
        password: "incorrect-password",
      });

      expect(response.status).toBe(403);
      expect(await SpacesHelper.getByIdFromDb(spaceId)).toStrictEqual(before);
    });

    it("should delete a protected space with the current password", async ({
      expect,
    }) => {
      const { data } = await SpacesHelper.create(
        [
          SpacesHelper.notes.createBaseData(userId, {
            baseSettings: {
              deleteRequiresPassword: true,
              pinned: false,
            },
          }),
        ],
        Cookie,
      );
      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("Protected space not created");
      }

      const response = await SpacesHelper.delete(spaceId, Cookie, {
        password,
      });

      expect(response.status).toBe(204);
      await SpacesHelper.ensureNotInDb({
        id: spaceId,
      });
      await SpacesBaseSettingsHelper.ensureNotInDb(spaceId);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.DELETE("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
        {
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await SpacesHelper.delete(spaceId, foreignCookie);

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("other", () => {
    it("should delete space", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await SpacesHelper.delete(spaceId, Cookie);

      expect(response.status).toBe(204);

      await SpacesHelper.ensureNotInDb({
        id: spaceId,
      });
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const response = await SpacesHelper.delete("invalid_id", Cookie);

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const response = await SpacesHelper.delete(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });
  });
});
