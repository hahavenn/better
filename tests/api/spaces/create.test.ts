/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeAll, describe, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";
import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "~~/shared/constants/spaces/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(SPACES_ENDPOINTS.CREATE, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    user = u;
    Cookie = c;
  });

  describe("name", () => {
    it("shouldn't create space without name", async ({ expect }) => {
      const description = ApiHelper.generate();

      const { name, ...toCreate } = SpacesHelper.notes.createBaseData(user.id, {
        description,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Space name must be string");

      await SpacesHelper.ensureNotInDb({
        description,
      });
    });
    it("shouldn't create space with incorrect name", async ({ expect }) => {
      const description = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          description,
        }),
        name: 1,
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Space name must be string");

      await SpacesHelper.ensureNotInDb({
        description,
      });
    });
    it("shouldn't create space with name longer than max", async ({
      expect,
    }) => {
      const name = "n".repeat(MAX_SPACE_NAME + 1);

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        `Max space name length is ${MAX_SPACE_NAME}`,
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("description", () => {
    it("shouldn't create space without description", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { description, ...toCreate } = SpacesHelper.notes.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space description must be string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create space with incorrect description", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        description: 1,
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space description must be string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create space with description longer than max", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        description: "d".repeat(MAX_SPACE_DESCRIPTION + 1),
        name,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        `Max space description length is ${MAX_SPACE_DESCRIPTION}`,
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("type", () => {
    it("shouldn't create space without type", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { type, ...toCreate } = SpacesHelper.notes.createBaseData(user.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Incorrect space type");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create space with incorrect type", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        type: "_incorrect_type",
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Incorrect space type");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("values", () => {
    it("shouldn't create space with values not array", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: "not_array",
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note space's values must be notes to create",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("userId", () => {
    it("shouldn't create space without userId", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { userId, ...toCreate } = SpacesHelper.notes.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "User's id must be uuid v4 string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create space with incorrect userId", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name,
        userId: "1",
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "User's id must be uuid v4 string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("baseSettings", () => {
    it("shouldn't create space without baseSettings", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { baseSettings, ...toCreate } = SpacesHelper.notes.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space baseSettings must be an object with pinned boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with incorrect baseSettings", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        baseSettings: 1,
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space baseSettings must be an object with pinned boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with incorrect pinned", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        baseSettings: {
          deleteRequiresPassword: false,
          pinned: 1,
        },
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Space pinned must be boolean");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("should create space with pinned baseSettings", async ({ expect }) => {
      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        baseSettings: {
          deleteRequiresPassword: false,
          pinned: true,
        },
      });

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();

      const spaceId = body.success[0]?.id;

      const space = await SpacesHelper.getByIdFromDb(spaceId);

      expect(space.baseSettings.pinned).toBe(true);
      SpacesHelper.expectToMatch(toCreate, space);
    });

    it("should create a deletion-protected space", async ({ expect }) => {
      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: false,
        },
      });

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);
      const space = await SpacesHelper.getByIdFromDb(body.success[0]?.id);
      expect(space.baseSettings.deleteRequiresPassword).toBe(true);
    });

    it("shouldn't create space without deletion-protection setting", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();
      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name,
      });
      const { deleteRequiresPassword, ...baseSettings } = toCreate.baseSettings;

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          {
            ...toCreate,
            baseSettings,
          },
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(deleteRequiresPassword).toBe(false);
      expect(response.status).toBe(400);
      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("should create space with default baseSettings", async ({ expect }) => {
      const toCreate = SpacesHelper.notes.createBaseData(user.id);

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      const spaceId = body.success[0]?.id;

      const space = await SpacesHelper.getByIdFromDb(spaceId);

      expect(space.baseSettings.pinned).toBe(false);
      expect(space.baseSettings.deleteRequiresPassword).toBe(false);
      SpacesHelper.expectToMatch(toCreate, space);
    });
  });

  describe("tempId", () => {
    it("should create space with tempId", async ({ expect }) => {
      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        tempId: "temp_1",
      });

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();
      expect(body.success[0]?.tempId).toBe(toCreate.tempId);

      const spaceId = body.success[0]?.id;

      const space = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(toCreate, space);
    });

    it("should create space without tempId", async ({ expect }) => {
      const toCreate = SpacesHelper.notes.createBaseData(user.id);

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();

      const spaceId = body.success[0]?.id;

      const space = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(toCreate, space);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("shouldn't create space without createdAt", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { createdAt, ...toCreate } = SpacesHelper.notes.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's createdAt property must be ISO date string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with incorrect createdAt", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: "123",
        name,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's createdAt property must be ISO date string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with createdAt without milliseconds", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30Z",
        name,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's createdAt property must be ISO date string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with updatedAt but without createdAt", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: null,
        name,
        updatedAt: "2026-04-26T15:49:30.472Z",
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Cannot specify updatedAt without createdAt",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space without updatedAt", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { updatedAt, ...toCreate } = SpacesHelper.notes.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's updatedAt property must be ISO date string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with incorrect updatedAt", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name,
        updatedAt: "123",
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's updatedAt property must be ISO date string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name,
        updatedAt: "2026-04-26T15:49:30Z",
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's updatedAt property must be ISO date string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("auth", () => {
    it("shouldn't create space with unauthorized user", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: null,
        description: null,
        name,
        updatedAt: null,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        method: "POST",
      });

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusMessage).toBe("Unauthorized");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with another user's userId", async ({
      expect,
    }) => {
      const { user: foreignUser } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const name = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(foreignUser.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(403);
      expect(createResponse.statusMessage).toBe("Forbidden to create");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("combined", () => {
    it("should create space with null optional properties", async ({
      expect,
    }) => {
      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: null,
        description: null,
        name: null,
        updatedAt: null,
      });

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();

      const spaceId = body.success[0]?.id;

      const space = await SpacesHelper.getByIdFromDb(spaceId);

      SpacesHelper.expectToMatch(toCreate, space);
    });
  });

  describe("other", () => {
    it("shouldn't create space with unexpected property", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        unexpectedProperty: "unexpected",
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create spaces with body not array", async ({ expect }) => {
      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify({}),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Expected data - array of spaces to create",
      );
    });
  });
});
