/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { SpacesGetFullResponse } from "~~/shared/apiResponses/spaces/getFull.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.GET_FULL.name} (notes)`, () => {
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

  describe("other", () => {
    it("should return full space with notes", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const noteToCreate_1 = NotesHelper.createBaseData(null, {
        name: ApiHelper.generate(),
      });
      const noteToCreate_2 = NotesHelper.createBaseData(null, {
        name: ApiHelper.generate(),
      });

      const noteId_1 = await NotesHelper.createOne(spaceId, Cookie, {
        name: noteToCreate_1.name,
      });
      const noteId_2 = await NotesHelper.createOne(spaceId, Cookie, {
        name: noteToCreate_2.name,
      });

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetFullResponse = await response.json();
      if (body.type !== "notes") {
        throw new Error("Expected a Notes space");
      }
      expect(response.status).toBe(200);
      expect(body.values).toHaveLength(2);

      const note_1 = body.values.find((note) => note.id === noteId_1);
      const note_2 = body.values.find((note) => note.id === noteId_2);
      if (!(note_1 && note_2)) {
        throw new Error("Notes not found in space values");
      }

      expect(note_1.afterId).toBeNull();
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_1,
          spaceId,
        },
        note_1,
      );
      expect(note_1.items).toHaveLength(0);

      expect(note_2.afterId).toBeNull();
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_2,
          spaceId,
        },
        note_2,
      );
      expect(note_2.items).toHaveLength(0);
    });

    it("should not return notes of other spaces", async ({ expect }) => {
      const spaceId_1 = await SpacesHelper.notes.createOne(Cookie, userId);
      const spaceId_2 = await SpacesHelper.notes.createOne(Cookie, userId);

      await NotesHelper.createOne(spaceId_1, Cookie);

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId_2),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetFullResponse = await response.json();
      if (body.type !== "notes") {
        throw new Error("Expected a Notes space");
      }
      expect(response.status).toBe(200);
      expect(body.values).toHaveLength(0);
    });
  });
});
