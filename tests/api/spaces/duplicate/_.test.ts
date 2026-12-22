/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeAll, describe, it } from "vitest";

import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import fullSchemas from "~~/shared/schemas/spaces/__fullMap/_.js";

describe(SPACES_ENDPOINTS.DUPLICATE(":spaceId"), () => {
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

  async function createSpaceWithData(spaceData?: Partial<SpaceDataToCreate>) {
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(userId, spaceData),
      ],
      Cookie,
    );

    const spaceId = data.success[0]?.id;
    if (!spaceId) {
      throw new Error("Space not created");
    }

    return {
      spaceId,
    };
  }

  describe("name", () => {
    it("should copy the name to the duplicate", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData({
        name: "Space to duplicate",
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.name).toBe("Space to duplicate");
    });

    it("should copy null name to the duplicate", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData({
        name: null,
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.name).toBeNull();
    });
  });

  describe("description", () => {
    it("should copy the description to the duplicate", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData({
        description: "Description to copy",
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.description).toBe("Description to copy");
    });

    it("should copy null description to the duplicate", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData({
        description: null,
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.description).toBeNull();
    });
  });

  describe("baseSettings", () => {
    it("should not copy the pinned base setting to the duplicate", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithData({
        baseSettings: {
          deleteRequiresPassword: false,
          pinned: true,
        },
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      const duplicate = await SpacesHelper.getByIdFromDb(response.body.id);
      expect(duplicate.baseSettings.pinned).toBe(false);
    });

    it("should copy deletion protection to the duplicate", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithData({
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: false,
        },
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }
      const duplicate = await SpacesHelper.getByIdFromDb(response.body.id);
      expect(duplicate.baseSettings.deleteRequiresPassword).toBe(true);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create the duplicate with fresh server-generated timestamps", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithData();
      const original = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }
      expect(response.body.createdAt)._toBeISODate();
      expect(response.body.updatedAt).toBe(response.body.createdAt);
      expect(response.body.createdAt).not.toBe(original.createdAt);
    });

    it("should not change the original's updatedAt", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData();
      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);

      // The original's updatedAt must not change (duplicating a space
      // does not modify the original)
      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
      expect(spaceAfter.updatedAt).toBe(spaceBefore.updatedAt);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData();
      const spacesBefore = (await SpacesHelper.get(Cookie)).spaces;

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.DUPLICATE(spaceId),
        {
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");

      const spacesAfter = (await SpacesHelper.get(Cookie)).spaces;
      expect(spacesAfter.length).toBe(spacesBefore.length);
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const { spaceId } = await createSpaceWithData();
      const spacesBefore = (await SpacesHelper.get(Cookie)).spaces;

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await SpacesHelper.duplicate(spaceId, foreignCookie);

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      const spacesAfter = (await SpacesHelper.get(Cookie)).spaces;
      expect(spacesAfter.length).toBe(spacesBefore.length);
    });
  });

  describe("combined", () => {
    it("should duplicate with all base properties copied at once", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithData({
        name: "Full copy space",
        description: "Full copy description",
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: true,
        },
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      expect(response.body.name).toBe("Full copy space");
      expect(response.body.description).toBe("Full copy description");

      // Pinned is the only base property that is not copied
      const duplicate = await SpacesHelper.getByIdFromDb(response.body.id);
      expect(duplicate.baseSettings.deleteRequiresPassword).toBe(true);
      expect(duplicate.baseSettings.pinned).toBe(false);
    });
  });

  describe("other", () => {
    it("should return the full duplicate matching the stored data", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithData();
      const original = (await SpacesHelper.getById(Cookie, spaceId)).space;

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      expect(
        fullSchemas[response.body.type].safeParse(response.body).success,
      ).toBe(true);
      expect(
        (await SpacesHelper.getById(Cookie, response.body.id)).space,
      ).toEqual(response.body);
      expect((await SpacesHelper.getById(Cookie, spaceId)).space).toEqual(
        original,
      );

      // The response body matches the stored duplicate
      const duplicateFromDb = await SpacesHelper.getByIdFromDb(
        response.body.id,
      );
      expect(duplicateFromDb.name).toBe(response.body.name);
      expect(duplicateFromDb.description).toBe(response.body.description);
      expect(duplicateFromDb.type).toBe(response.body.type);
      expect(duplicateFromDb.userId).toBe(userId);

      // The copy belongs to the same user
      expect(response.body.userId).toBe(userId);
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const response = await SpacesHelper.duplicate("invalid_id", Cookie);

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const response = await SpacesHelper.duplicate(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });
  });
});
