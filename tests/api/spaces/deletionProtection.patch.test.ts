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

describe(SPACES_ENDPOINTS.DELETION_PROTECTION.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let password: string;
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    password = ApiHelper.generate();
    const registered = await UsersHelper.register({
      password,
      username: ApiHelper.generate(),
    });

    Cookie = registered.Cookie;
    userId = registered.user.id;
  });

  const updateProtection = (spaceId: string, body: unknown, cookie = Cookie) =>
    ApiHelper.fetch(SPACES_ENDPOINTS.DELETION_PROTECTION(spaceId), {
      body: JSON.stringify(body),
      headers: {
        Cookie: cookie,
      },
      method: "PATCH",
    });

  describe("baseSettings", () => {
    it("should enable deletion protection without a password", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const before = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await updateProtection(spaceId, {
        enabled: true,
      });

      expect(response.status).toBe(204);
      const after = await SpacesHelper.getByIdFromDb(spaceId);
      expect(after.baseSettings.deleteRequiresPassword).toBe(true);
      expect(after.updatedAt).not.toBe(before.updatedAt);
    });

    it("should disable deletion protection with the current password", async ({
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

      const response = await updateProtection(spaceId, {
        enabled: false,
        password,
      });

      expect(response.status).toBe(204);
      expect(
        (await SpacesHelper.getByIdFromDb(spaceId)).baseSettings
          .deleteRequiresPassword,
      ).toBe(false);
    });

    it("should keep protection when the password is incorrect", async ({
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

      const response = await updateProtection(spaceId, {
        enabled: false,
        password: "incorrect-password",
      });

      expect(response.status).toBe(403);
      expect(response.statusMessage).toBe("Invalid password");
      expect(await SpacesHelper.getByIdFromDb(spaceId)).toStrictEqual(before);
    });

    it("should reject disabling without a password", async ({ expect }) => {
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

      const response = await updateProtection(spaceId, {
        enabled: false,
      });

      expect(response.status).toBe(422);
      expect(
        (await SpacesHelper.getByIdFromDb(spaceId)).baseSettings
          .deleteRequiresPassword,
      ).toBe(true);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.DELETION_PROTECTION(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        ),
        {
          body: JSON.stringify({
            enabled: true,
          }),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
    });

    it("should hide another user's space", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const foreign = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await updateProtection(
        spaceId,
        {
          enabled: true,
        },
        foreign.Cookie,
      );

      expect(response.status).toBe(404);
      expect(
        (await SpacesHelper.getByIdFromDb(spaceId)).baseSettings
          .deleteRequiresPassword,
      ).toBe(false);
    });
  });

  describe("other", () => {
    it("should reject an invalid space id", async ({ expect }) => {
      const response = await updateProtection("invalid-id", {
        enabled: true,
      });

      expect(response.status).toBe(400);
    });

    it("should reject an unexpected property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await updateProtection(spaceId, {
        enabled: true,
        password: "not-accepted-while-enabling",
      });

      expect(response.status).toBe(422);
      expect(
        (await SpacesHelper.getByIdFromDb(spaceId)).baseSettings
          .deleteRequiresPassword,
      ).toBe(false);
    });
  });
});
