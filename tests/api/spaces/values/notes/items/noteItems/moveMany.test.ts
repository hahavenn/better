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

describe(NOTE_ITEMS_ENDPOINTS.MOVE_MANY.name, () => {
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
        NOTE_ITEMS_ENDPOINTS.MOVE_MANY(
          "9dde9c41-1ace-4534-925f-e18badd7a5ce",
          "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
        ),
        {
          body: JSON.stringify({
            noteItemIds: [
              "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
            ],
            targetNoteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
            targetSpaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
          }),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
    });
  });

  describe("other", () => {
    it("moves a source-ordered selection and normalizes completion", async ({
      expect,
    }) => {
      const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
        canBeComplete: true,
      });
      const firstId = await NoteItemsHelper.createOne(
        sourceSpaceId,
        sourceNoteId,
        Cookie,
        {
          complete: true,
          value: "First",
        },
      );
      const secondId = await NoteItemsHelper.createOne(
        sourceSpaceId,
        sourceNoteId,
        Cookie,
        {
          complete: true,
          value: "Second",
        },
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const targetNoteId = await NotesHelper.createOne(targetSpaceId, Cookie, {
        canBeComplete: false,
      });

      const response = await NoteItemsHelper.moveMany(
        sourceSpaceId,
        sourceNoteId,
        {
          noteItemIds: [
            secondId,
            firstId,
          ],
          targetNoteId,
          targetSpaceId,
        },
        Cookie,
      );

      expect(response.status).toBe(200);
      expect(response.body?.map(({ value }) => value)).toEqual([
        "First",
        "Second",
      ]);
      expect(response.body?.every(({ complete }) => !complete)).toBe(true);
      expect(await NoteItemsHelper.getByNoteId(sourceNoteId)).toEqual([]);
      expect(await NoteItemsHelper.getByNoteId(targetNoteId)).toHaveLength(2);
    });

    it("does not move a selection to another user's space", async ({
      expect,
    }) => {
      const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
      const sourceItemId = await NoteItemsHelper.createOne(
        sourceSpaceId,
        sourceNoteId,
        Cookie,
      );
      const foreignUser = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const targetSpaceId = await SpacesHelper.notes.createOne(
        foreignUser.Cookie,
        foreignUser.user.id,
      );
      const targetNoteId = await NotesHelper.createOne(
        targetSpaceId,
        foreignUser.Cookie,
      );

      const response = await NoteItemsHelper.moveMany(
        sourceSpaceId,
        sourceNoteId,
        {
          noteItemIds: [
            sourceItemId,
          ],
          targetNoteId,
          targetSpaceId,
        },
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(await NoteItemsHelper.getByNoteId(sourceNoteId)).toHaveLength(1);
      expect(await NoteItemsHelper.getByNoteId(targetNoteId)).toEqual([]);
    });

    it("creates one untitled target note when its id is null", async ({
      expect,
    }) => {
      const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
      const itemId = await NoteItemsHelper.createOne(
        sourceSpaceId,
        sourceNoteId,
        Cookie,
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NoteItemsHelper.moveMany(
        sourceSpaceId,
        sourceNoteId,
        {
          noteItemIds: [
            itemId,
          ],
          targetNoteId: null,
          targetSpaceId,
        },
        Cookie,
      );

      expect(response.status).toBe(200);
      const targetNotes = await NotesHelper.getBySpaceId(targetSpaceId);
      expect(targetNotes).toHaveLength(1);
      expect(targetNotes[0]).toMatchObject({
        canBeComplete: false,
        name: null,
      });
      expect(response.body?.[0]?.noteId).toBe(targetNotes[0]?.id);
    });

    it("rolls back when one selected item belongs to another note", async ({
      expect,
    }) => {
      const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
      const otherNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
      const sourceItemId = await NoteItemsHelper.createOne(
        sourceSpaceId,
        sourceNoteId,
        Cookie,
      );
      const foreignItemId = await NoteItemsHelper.createOne(
        sourceSpaceId,
        otherNoteId,
        Cookie,
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const targetNoteId = await NotesHelper.createOne(targetSpaceId, Cookie);

      const response = await NoteItemsHelper.moveMany(
        sourceSpaceId,
        sourceNoteId,
        {
          noteItemIds: [
            sourceItemId,
            foreignItemId,
          ],
          targetNoteId,
          targetSpaceId,
        },
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(await NoteItemsHelper.getByNoteId(sourceNoteId)).toHaveLength(1);
      expect(await NoteItemsHelper.getByNoteId(otherNoteId)).toHaveLength(1);
      expect(await NoteItemsHelper.getByNoteId(targetNoteId)).toEqual([]);
    });
  });
});
