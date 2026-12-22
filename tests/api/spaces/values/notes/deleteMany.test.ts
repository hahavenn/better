/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectResult, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.DELETE_MANY.name, () => {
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

  describe("afterId", () => {
    it("links a survivor to the nearest predecessor outside the deleted chain", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstId = await NotesHelper.createOne(spaceId, Cookie);
      const secondId = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: firstId,
      });
      const thirdId = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: secondId,
      });
      const fourthId = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: thirdId,
      });

      const response = await NotesHelper.deleteMany(
        spaceId,
        [
          secondId,
          thirdId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      await NotesHelper.ensureNotInDb({
        id: secondId,
      });
      await NotesHelper.ensureNotInDb({
        id: thirdId,
      });
      expect((await NotesHelper.getByIdFromDb(fourthId)).afterId).toBe(firstId);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("touches the space once when selected notes are deleted", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await NotesHelper.deleteMany(
        spaceId,
        [
          noteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
      expect(new Date(spaceAfter.updatedAt).getTime()).toBeGreaterThan(
        new Date(spaceBefore.updatedAt).getTime(),
      );
    });
  });

  describe("auth", () => {
    it("fails without auth", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DELETE_MANY(spaceId),
        {
          body: JSON.stringify([
            noteId,
          ]),
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");
      expect((await NotesHelper.getByIdFromDb(noteId)).id).toBe(noteId);
    });

    it("hides a space owned by another user", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.deleteMany(
        spaceId,
        [
          noteId,
        ],
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
      expect((await NotesHelper.getByIdFromDb(noteId)).id).toBe(noteId);
    });

    it("rolls back when one selected note belongs to another space", async ({
      expect,
    }) => {
      const firstSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const secondSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstNoteId = await NotesHelper.createOne(firstSpaceId, Cookie);
      const foreignNoteId = await NotesHelper.createOne(secondSpaceId, Cookie);

      const response = await NotesHelper.deleteMany(
        firstSpaceId,
        [
          firstNoteId,
          foreignNoteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
      expect((await NotesHelper.getByIdFromDb(firstNoteId)).id).toBe(
        firstNoteId,
      );
      expect((await NotesHelper.getByIdFromDb(foreignNoteId)).id).toBe(
        foreignNoteId,
      );
    });
  });

  describe("other", () => {
    it("deletes selected notes and preserves unselected notes", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const selectedId = await NotesHelper.createOne(spaceId, Cookie);
      const preservedId = await NotesHelper.createOne(spaceId, Cookie);

      const response = await NotesHelper.deleteMany(
        spaceId,
        [
          selectedId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      await NotesHelper.ensureNotInDb({
        id: selectedId,
      });
      expect((await NotesHelper.getByIdFromDb(preservedId)).id).toBe(
        preservedId,
      );
    });

    it("deletes every note only with the explicit delete-all query", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstId = await NotesHelper.createOne(spaceId, Cookie);
      const secondId = await NotesHelper.createOne(spaceId, Cookie);

      const response = await NotesHelper.deleteMany(spaceId, null, Cookie);

      expect(response.status).toBe(204);
      await NotesHelper.ensureNotInDb({
        id: firstId,
      });
      await NotesHelper.ensureNotInDb({
        id: secondId,
      });
    });

    it("accepts explicit delete-all for an empty space", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.deleteMany(spaceId, null, Cookie);

      expect(response.status).toBe(204);
    });

    it.each([
      [
        "missing body and query",
        NOTES_ENDPOINTS.DELETE_MANY,
        undefined,
      ],
      [
        "empty array",
        NOTES_ENDPOINTS.DELETE_MANY,
        [],
      ],
      [
        "duplicate ids",
        NOTES_ENDPOINTS.DELETE_MANY,
        [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
      ],
      [
        "object body",
        NOTES_ENDPOINTS.DELETE_MANY,
        {
          ids: [
            "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          ],
        },
      ],
      [
        "body combined with delete-all",
        NOTES_ENDPOINTS.DELETE_ALL,
        [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
      ],
    ])("rejects %s", async (_name, endpoint, body) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await ApiHelper.fetch(endpoint(spaceId), {
        ...(body === undefined
          ? {}
          : {
              body: JSON.stringify(body),
            }),
        headers: {
          Cookie,
        },
        method: "DELETE",
      });

      expectResult(response.status).toBe(400);
    });

    it.each([
      "false",
      "1",
      "true&deleteAll=true",
      "true&unexpected=value",
    ])("rejects deleteAll=%s", async (query) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await ApiHelper.fetch(
        `${NOTES_ENDPOINTS.DELETE_MANY(spaceId)}?deleteAll=${query}`,
        {
          headers: {
            Cookie,
          },
          method: "DELETE",
        },
      );

      expectResult(response.status).toBe(400);
    });

    it("fails with invalid space id", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DELETE_ALL("invalid-id"),
        {
          headers: {
            Cookie,
          },
          method: "DELETE",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });
  });
});
