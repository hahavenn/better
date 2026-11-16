/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTE_ITEMS_ENDPOINTS.DELETE_MANY.name, () => {
  let Cookie: string;
  let userId: string;

  beforeAll(async () => {
    const registered = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    Cookie = registered.Cookie;
    userId = registered.user.id;
  });

  describe("auth", () => {
    it("fails without authentication", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.DELETE_MANY(
          "9dde9c41-1ace-4534-925f-e18badd7a5ce",
          "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
        ),
        {
          body: JSON.stringify([
            "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
          ]),
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
    });
  });

  describe("other", () => {
    it("deletes selected items and preserves unselected items", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const deletedId = await NoteItemsHelper.createOne(
        spaceId,
        noteId,
        Cookie,
      );
      const preservedId = await NoteItemsHelper.createOne(
        spaceId,
        noteId,
        Cookie,
      );

      const response = await NoteItemsHelper.deleteMany(
        spaceId,
        noteId,
        [
          deletedId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      await NoteItemsHelper.ensureNotInDb({
        id: deletedId,
      });
      expect((await NoteItemsHelper.getByIdFromDb(preservedId)).id).toBe(
        preservedId,
      );
    });

    it("does not delete another user's selected items", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const itemId = await NoteItemsHelper.createOne(spaceId, noteId, Cookie);
      const foreignUser = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NoteItemsHelper.deleteMany(
        spaceId,
        noteId,
        [
          itemId,
        ],
        foreignUser.Cookie,
      );

      expect(response.status).toBe(404);
      expect((await NoteItemsHelper.getByIdFromDb(itemId)).id).toBe(itemId);
    });

    it("rolls back when one selected item belongs to another note", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const otherNoteId = await NotesHelper.createOne(spaceId, Cookie);
      const sourceItemId = await NoteItemsHelper.createOne(
        spaceId,
        noteId,
        Cookie,
      );
      const foreignItemId = await NoteItemsHelper.createOne(
        spaceId,
        otherNoteId,
        Cookie,
      );

      const response = await NoteItemsHelper.deleteMany(
        spaceId,
        noteId,
        [
          sourceItemId,
          foreignItemId,
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect((await NoteItemsHelper.getByIdFromDb(sourceItemId)).id).toBe(
        sourceItemId,
      );
      expect((await NoteItemsHelper.getByIdFromDb(foreignItemId)).id).toBe(
        foreignItemId,
      );
    });
  });
});
