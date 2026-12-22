/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectValue, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.COPY(":spaceId", ":noteId"), () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const registered = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    Cookie = registered.Cookie;
    userId = registered.user.id;
  });

  async function createSourceNote() {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const noteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      canBeComplete: true,
      palette: "forest",
      name: "Source note",
    });
    await NoteItemsHelper.createOne(sourceSpaceId, noteId, Cookie, {
      complete: true,
      value: "Completed value",
    });
    await NoteItemsHelper.createOne(sourceSpaceId, noteId, Cookie, {
      complete: false,
      value: "Pending value",
    });

    return {
      noteId,
      sourceSpaceId,
    };
  }

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const { noteId, sourceSpaceId } = await createSourceNote();
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.COPY(sourceSpaceId, noteId),
        {
          body: JSON.stringify({
            targetSpaceId,
          }),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(await NotesHelper.getBySpaceId(targetSpaceId)).toHaveLength(0);
    });

    it("should hide a target space owned by another user", async ({
      expect,
    }) => {
      const { noteId, sourceSpaceId } = await createSourceNote();
      const foreign = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const targetSpaceId = await SpacesHelper.notes.createOne(
        foreign.Cookie,
        foreign.user.id,
      );

      const response = await NotesHelper.copy(
        sourceSpaceId,
        noteId,
        targetSpaceId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
      expect(await NotesHelper.getBySpaceId(targetSpaceId)).toHaveLength(0);
    });
  });

  describe("combined", () => {
    it("should copy full content as the first target note without changing the source", async ({
      expect,
    }) => {
      const { noteId, sourceSpaceId } = await createSourceNote();
      const sourceBefore = await NotesHelper.getByIdFromDb(noteId);
      const sourceItemsBefore = await NoteItemsHelper.getByNoteId(noteId);
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const previousFirstId = await NotesHelper.createOne(
        targetSpaceId,
        Cookie,
        {
          name: "Previous first",
        },
      );
      const previousSecondId = await NotesHelper.createOne(
        targetSpaceId,
        Cookie,
        {
          afterId: previousFirstId,
          name: "Previous second",
        },
      );
      const targetBefore = await SpacesHelper.getByIdFromDb(targetSpaceId);

      const response = await NotesHelper.copy(
        sourceSpaceId,
        noteId,
        targetSpaceId,
        Cookie,
      );

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        afterId: null,
        canBeComplete: true,
        palette: "forest",
        name: "Source note",
        spaceId: targetSpaceId,
      });
      expect(response.body?.id).not.toBe(noteId);
      expect(response.body?.createdAt)._toBeISODate();
      expect(response.body?.updatedAt).toBe(response.body?.createdAt);
      expect(response.body?.items).toHaveLength(2);
      expect(response.body?.items).toEqual([
        expect.objectContaining({
          complete: true,
          noteId: response.body?.id,
          value: "Completed value",
        }),
        expect.objectContaining({
          complete: false,
          noteId: response.body?.id,
          value: "Pending value",
        }),
      ]);
      expect(response.body?.items[0]?.id).not.toBe(sourceItemsBefore[0]?.id);

      const targetNotes = await NotesHelper.getBySpaceId(targetSpaceId);
      expect(
        SharedNotesHelper.sortByAfterId(targetNotes).map((note) => note.id),
      ).toEqual([
        response.body?.id,
        previousFirstId,
        previousSecondId,
      ]);
      const previousFirst = await NotesHelper.getByIdFromDb(previousFirstId);
      expect(previousFirst.afterId).toBe(response.body?.id);

      const targetAfter = await SpacesHelper.getByIdFromDb(targetSpaceId);
      expect(targetAfter.updatedAt).toBe(response.body?.updatedAt);
      expect(targetAfter.updatedAt).not.toBe(targetBefore.updatedAt);

      expect(await NotesHelper.getByIdFromDb(noteId)).toEqual(sourceBefore);
      expect(await NoteItemsHelper.getByNoteId(noteId)).toEqual(
        sourceItemsBefore,
      );
    });
  });

  describe("other", () => {
    it("should reject the source space as the target", async ({ expect }) => {
      const { noteId, sourceSpaceId } = await createSourceNote();

      const response = await NotesHelper.copy(
        sourceSpaceId,
        noteId,
        sourceSpaceId,
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Target space must be different from source space",
      );
    });

    it.each([
      [
        "missing target",
        {},
      ],
      [
        "invalid target",
        {
          targetSpaceId: "invalid",
        },
      ],
      [
        "unexpected property",
        {
          targetSpaceId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          unexpected: true,
        },
      ],
    ])("should reject an invalid body: %s", async (_name, body) => {
      const { noteId, sourceSpaceId } = await createSourceNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.COPY(sourceSpaceId, noteId),
        {
          body: JSON.stringify(body),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expectValue(response.status).toBe(400);
    });

    it("should reject a note from another source space", async ({ expect }) => {
      const { noteId } = await createSourceNote();
      const anotherSourceId = await SpacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.copy(
        anotherSourceId,
        noteId,
        targetSpaceId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
    });
  });
});
