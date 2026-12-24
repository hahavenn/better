/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeAll, describe, it } from "vitest";

import type {
  SpaceBase,
  SpaceDataToUpdate,
} from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";
import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "~~/shared/constants/spaces/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(SPACES_ENDPOINTS.PATCH.name, () => {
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

  describe("id", () => {
    it("should fail with forbidden id property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "id"');

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("name", () => {
    it("should update space name", async ({ expect }) => {
      const nameAfter: SpaceBase["name"] = ApiHelper.generate();

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.patch(
        spaceId,
        {
          name: nameAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(
        {
          ...spaceBefore,
          id: null,
          name: nameAfter,
          updatedAt: null,
        },
        spaceAfter,
      );
      expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
    });

    it("should fail with non-string name", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            name: 1,
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space name must be string");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with name longer than max", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            name: "a".repeat(MAX_SPACE_NAME + 1),
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        `Max space name length is ${MAX_SPACE_NAME}`,
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("description", () => {
    it("should update space description", async ({ expect }) => {
      const descriptionAfter: SpaceBase["description"] = ApiHelper.generate();

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.patch(
        spaceId,
        {
          description: descriptionAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(
        {
          ...spaceBefore,
          id: null,
          description: descriptionAfter,
          updatedAt: null,
        },
        spaceAfter,
      );
      expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
    });

    it("should fail with non-string description", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            description: 1,
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space description must be string");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with description longer than max", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            description: "a".repeat(MAX_SPACE_DESCRIPTION + 1),
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        `Max space description length is ${MAX_SPACE_DESCRIPTION}`,
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("type", () => {
    it("should fail with forbidden type property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            type: "notes",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "type"');

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("archivedAt", () => {
    it("retains content and protection, rejects pin changes and restores the same space", async ({
      expect,
    }) => {
      const baseSettings = {
        deleteRequiresPassword: true,
        pinned: true,
      };
      const id = await SpacesHelper.notes.createOne(Cookie, userId, {
        baseSettings,
      });
      const original = (await SpacesHelper.getById(Cookie, id)).space;
      expect(original.archivedAt).toBeNull();

      const archivedAt = "2026-06-10T09:12:13.456Z";
      await SpacesHelper.patch(
        id,
        {
          archivedAt,
        },
        Cookie,
      );
      const archived = {
        ...original,
        archivedAt,
        updatedAt: archivedAt,
      };
      expect((await SpacesHelper.getById(Cookie, id)).space).toStrictEqual(
        archived,
      );
      expect(
        (await SpacesHelper.get(Cookie)).spaces.find(
          (space) => space.id === id,
        ),
      ).toMatchObject({
        archivedAt,
        baseSettings,
        updatedAt: archivedAt,
      });

      const conflict = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(id), {
        body: JSON.stringify({
          name: "Rejected",
          baseSettings: {
            pinned: false,
          },
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });
      expect(conflict.status).toBe(409);
      expect((await SpacesHelper.getById(Cookie, id)).space).toStrictEqual(
        archived,
      );

      await SpacesHelper.patch(
        id,
        {
          name: "Edited",
        },
        Cookie,
      );
      expect((await SpacesHelper.getByIdFromDb(id)).archivedAt).toBe(
        archivedAt,
      );
      expect(
        (await SpacesHelper.duplicate(id, Cookie)).body?.archivedAt,
      ).toBeNull();

      await SpacesHelper.patch(
        id,
        {
          archivedAt: null,
        },
        Cookie,
      );
      const restored = await SpacesHelper.getByIdFromDb(id);
      expect(restored).toMatchObject({
        archivedAt: null,
        baseSettings,
        name: "Edited",
      });
      expect(restored.updatedAt).not.toBe(archivedAt);
    });

    it.for([
      {
        archivedAt: "2026-01-01T00:00:00Z",
      },
      {
        archivedAt: false,
      },
      {
        archivedAt: null,
        baseSettings: {
          pinned: true,
        },
      },
    ])("rejects invalid transitions %j", async (body, { expect }) => {
      const id = await SpacesHelper.notes.createOne(Cookie, userId);
      const before = await SpacesHelper.getByIdFromDb(id);
      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(id), {
        body: JSON.stringify(body),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });
      expect(response.status).toBe(400);
      expect(await SpacesHelper.getByIdFromDb(id)).toStrictEqual(before);
    });
  });

  describe("baseSettings", () => {
    it("should update space pinned", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.patch(
        spaceId,
        {
          baseSettings: {
            pinned: true,
          },
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(
        {
          ...spaceBefore,
          id: null,
          baseSettings: {
            deleteRequiresPassword:
              spaceBefore.baseSettings.deleteRequiresPassword,
            pinned: true,
          },
          updatedAt: null,
        },
        spaceAfter,
      );
      expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
    });

    it("should fail with invalid baseSettings", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            baseSettings: 1,
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space baseSettings must be an object with pinned boolean",
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with invalid pinned", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            baseSettings: {
              pinned: 1,
            },
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space pinned must be boolean");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should reject deletion protection in the general endpoint", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(spaceId), {
        body: JSON.stringify({
          baseSettings: {
            deleteRequiresPassword: true,
          },
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expect(response.status).toBe(400);
      expect(await SpacesHelper.getByIdFromDb(spaceId)).toStrictEqual(
        spaceBefore,
      );
    });
  });

  describe("userId", () => {
    it("should fail with forbidden userId property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            userId,
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "userId"');

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should update space with provided updatedAt", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const updatedAtAfter: SpaceBase["updatedAt"] = "2026-05-02T10:00:00.000Z";

      const response = await SpacesHelper.patch(
        spaceId,
        {
          updatedAt: updatedAtAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(
        {
          ...spaceBefore,
          id: null,
          updatedAt: updatedAtAfter,
        },
        spaceAfter,
      );
    });

    it("should set updatedAt to current time when not provided", async ({
      expect,
    }) => {
      const nameAfter: SpaceBase["name"] = ApiHelper.generate();

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await SpacesHelper.patch(
        spaceId,
        {
          name: nameAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(
        {
          ...spaceBefore,
          id: null,
          name: nameAfter,
          updatedAt: null,
        },
        spaceAfter,
      );
      expect(new Date(spaceAfter.updatedAt ?? "").getTime()).toBeGreaterThan(
        new Date(spaceBefore.updatedAt ?? "").getTime(),
      );
    });

    it("should fail with invalid updatedAt", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            updatedAt: "123",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space's updatedAt property must be ISO date string",
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            updatedAt: "2026-05-02T10:00:00Z",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space's updatedAt property must be ISO date string",
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with forbidden createdAt property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            createdAt: "2026-04-26T15:49:30.472Z",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "createdAt"');

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            archivedAt: "2026-06-01T12:00:00.000Z",
            name: ApiHelper.generate(),
          }),
          headers: {
            Cookie: foreignCookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });

  describe("combined", () => {
    it("should update space with all allowed properties", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const baseSettings: NonNullable<SpaceDataToUpdate["baseSettings"]> = {
        pinned: true,
      };
      const description: SpaceBase["description"] = ApiHelper.generate();
      const name: SpaceBase["name"] = ApiHelper.generate();
      const updatedAt: SpaceBase["updatedAt"] = "2026-05-01T10:00:00.000Z";

      const toUpdate: SpaceDataToUpdate = {
        baseSettings,
        description,
        name,
        updatedAt,
      };

      const response = await SpacesHelper.patch(spaceId, toUpdate, Cookie);

      expect(response.status).toBe(204);

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(
        {
          ...spaceBefore,
          id: null,
          baseSettings: {
            ...spaceBefore.baseSettings,
            pinned: baseSettings.pinned ?? spaceBefore.baseSettings.pinned,
          },
          description,
          name,
          updatedAt,
        },
        spaceAfter,
      );
    });
  });

  describe("other", () => {
    it("should fail when space doesn't exist", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH("invalid_id"),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail without body", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Invalid input: expected object, received undefined",
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with empty body", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({}),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("No data to update");

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });

    it("should fail with unexpected property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.PATCH(spaceBefore.id),
        {
          body: JSON.stringify({
            unknownProperty: "unknown",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        'Unrecognized key: "unknownProperty"',
      );

      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);

      expect(spaceAfter).toStrictEqual(spaceBefore);
    });
  });
});
