/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, it } from "vitest";

import type { SpacesGetResponse } from "~~/shared/apiResponses/spaces/get.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(SPACES_ENDPOINTS.GET, () => {
  describe("type", () => {
    it("should return filtered spaces by type", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate_1 = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
      });
      const toCreate_2 = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.473Z",
        name: ApiHelper.generate(),
        updatedAt: "2026-04-26T15:49:30.473Z",
      });

      await SpacesHelper.create(
        [
          toCreate_1,
        ],
        Cookie,
      );
      await SpacesHelper.create(
        [
          toCreate_2,
        ],
        Cookie,
      );

      const response = await ApiHelper.fetch(
        `${SPACES_ENDPOINTS.GET}?type=notes`,
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetResponse = await response.json();
      expect(response.status).toBe(200);
      expect(body).toHaveLength(2);

      const space_1 = body[0];
      const space_2 = body[1];
      if (!(space_1 && space_2)) {
        throw new Error("Spaces not found");
      }

      SpacesHelper.expectToMatch(toCreate_1, space_1);
      SpacesHelper.expectToMatch(toCreate_2, space_2);
    });

    it("should fail with invalid type", async ({ expect }) => {
      const { Cookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        `${SPACES_ENDPOINTS.GET}?type=invalid`,
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Invalid space type");
    });
  });

  describe("baseSettings", () => {
    it("should return spaces with baseSettings", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: true,
        },
        name: ApiHelper.generate(),
      });

      await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const { status, spaces } = await SpacesHelper.get(Cookie);
      expect(status).toBe(200);
      expect(spaces).toHaveLength(1);

      const space = spaces[0];
      if (!space) {
        throw new Error("Space not found");
      }

      expect(space.baseSettings).toStrictEqual({
        deleteRequiresPassword: true,
        pinned: true,
      });
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.GET, {
        method: "GET",
      });

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");
    });
  });

  describe("other", () => {
    it("should return all spaces without filters", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate_1 = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
      });
      const toCreate_2 = SpacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.473Z",
        name: ApiHelper.generate(),
        updatedAt: "2026-04-26T15:49:30.473Z",
      });

      await SpacesHelper.create(
        [
          toCreate_1,
        ],
        Cookie,
      );
      await SpacesHelper.create(
        [
          toCreate_2,
        ],
        Cookie,
      );

      const { status, spaces } = await SpacesHelper.get(Cookie);
      expect(status).toBe(200);
      expect(spaces).toHaveLength(2);

      const space_1 = spaces[0];
      const space_2 = spaces[1];
      if (!(space_1 && space_2)) {
        throw new Error("Spaces not found");
      }

      SpacesHelper.expectToMatch(toCreate_1, space_1);
      SpacesHelper.expectToMatch(toCreate_2, space_2);
    });

    it("should not return spaces with settings key", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
      });

      await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const { status, spaces } = await SpacesHelper.get(Cookie);
      expect(status).toBe(200);
      expect(spaces).toHaveLength(1);

      const space = spaces[0];
      if (!space) {
        throw new Error("Space not found");
      }

      // Type-specific settings come only with the full space - the list
      // response carries no `settings` key at all
      expect("settings" in space).toBe(false);
    });

    it("should return empty array when user has no spaces", async ({
      expect,
    }) => {
      const { Cookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.GET, {
        headers: {
          Cookie,
        },
        method: "GET",
      });

      const body: SpacesGetResponse = await response.json();
      expect(response.status).toBe(200);
      expect(body).toHaveLength(0);
    });

    it("should fail with unexpected query parameter", async ({ expect }) => {
      const { Cookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        `${SPACES_ENDPOINTS.GET}?type=notes&foo=bar`,
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "foo"');
    });
  });
});
