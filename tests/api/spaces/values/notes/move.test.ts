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

describe(NOTES_ENDPOINTS.MOVE(":spaceId", ":noteId"), () => {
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

  async function createMoveData() {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourcePredecessorId = await NotesHelper.createOne(
      sourceSpaceId,
      Cookie,
      {
        name: "Source predecessor",
      },
    );
    const noteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      afterId: sourcePredecessorId,
      canBeComplete: true,
      palette: "forest",
      name: "Note to move",
    });
    const sourceFollowerId = await NotesHelper.createOne(
      sourceSpaceId,
      Cookie,
      {
        afterId: noteId,
        name: "Source follower",
      },
    );
    await NoteItemsHelper.createOne(sourceSpaceId, noteId, Cookie, {
      complete: true,
      value: "Preserved completed value",
    });
    await NoteItemsHelper.createOne(sourceSpaceId, noteId, Cookie, {
      complete: false,
      value: "Preserved pending value",
    });

    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetHeadId = await NotesHelper.createOne(targetSpaceId, Cookie, {
      name: "Target head",
    });
    const targetFollowerId = await NotesHelper.createOne(
      targetSpaceId,
      Cookie,
      {
        afterId: targetHeadId,
        name: "Target follower",
      },
    );

    return {
      noteId,
      sourceFollowerId,
      sourcePredecessorId,
      sourceSpaceId,
      targetFollowerId,
      targetHeadId,
      targetSpaceId,
    };
  }

  describe("auth", () => {
    it("should fail without auth and leave the source unchanged", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const sourceBefore = await NotesHelper.getByIdFromDb(data.noteId);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.MOVE(data.sourceSpaceId, data.noteId),
        {
          body: JSON.stringify({
            targetSpaceId: data.targetSpaceId,
          }),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(await NotesHelper.getByIdFromDb(data.noteId)).toEqual(
        sourceBefore,
      );
    });

    it("should hide a target space owned by another user", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const foreign = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const foreignTargetId = await SpacesHelper.notes.createOne(
        foreign.Cookie,
        foreign.user.id,
      );

      const response = await NotesHelper.move(
        data.sourceSpaceId,
        data.noteId,
        foreignTargetId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
      expect((await NotesHelper.getByIdFromDb(data.noteId)).spaceId).toBe(
        data.sourceSpaceId,
      );
    });
  });

  describe("combined", () => {
    it("should preserve identity and content while relinking both space orders", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const noteBefore = await NotesHelper.getByIdFromDb(data.noteId);
      const itemsBefore = await NoteItemsHelper.getByNoteId(data.noteId);

      const response = await NotesHelper.move(
        data.sourceSpaceId,
        data.noteId,
        data.targetSpaceId,
        Cookie,
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        afterId: null,
        canBeComplete: noteBefore.canBeComplete,
        palette: "forest",
        createdAt: noteBefore.createdAt,
        id: data.noteId,
        name: noteBefore.name,
        spaceId: data.targetSpaceId,
      });
      expect(response.body?.items).toEqual(
        itemsBefore.map((item) => ({
          ...item,
          file: null,
        })),
      );

      const moved = await NotesHelper.getByIdFromDb(data.noteId);
      expect(moved).toEqual({
        ...noteBefore,
        afterId: null,
        updatedAt: response.body?.updatedAt,
        spaceId: data.targetSpaceId,
      });
      expect(await NoteItemsHelper.getByNoteId(data.noteId)).toEqual(
        itemsBefore,
      );

      const sourceNotes = await NotesHelper.getBySpaceId(data.sourceSpaceId);
      expect(
        SharedNotesHelper.sortByAfterId(sourceNotes).map((note) => note.id),
      ).toEqual([
        data.sourcePredecessorId,
        data.sourceFollowerId,
      ]);
      const sourceFollower = await NotesHelper.getByIdFromDb(
        data.sourceFollowerId,
      );
      expect(sourceFollower.afterId).toBe(data.sourcePredecessorId);
      expect(sourceFollower.updatedAt).toBe(moved.updatedAt);

      const targetNotes = await NotesHelper.getBySpaceId(data.targetSpaceId);
      expect(
        SharedNotesHelper.sortByAfterId(targetNotes).map((note) => note.id),
      ).toEqual([
        data.noteId,
        data.targetHeadId,
        data.targetFollowerId,
      ]);
      const targetHead = await NotesHelper.getByIdFromDb(data.targetHeadId);
      expect(targetHead.afterId).toBe(data.noteId);
      expect(targetHead.updatedAt).toBe(moved.updatedAt);

      const sourceSpace = await SpacesHelper.getByIdFromDb(data.sourceSpaceId);
      const targetSpace = await SpacesHelper.getByIdFromDb(data.targetSpaceId);
      expect(sourceSpace.updatedAt).toBe(moved.updatedAt);
      expect(targetSpace.updatedAt).toBe(moved.updatedAt);
    });
  });

  describe("other", () => {
    it("should reject the source space as the target", async ({ expect }) => {
      const data = await createMoveData();

      const response = await NotesHelper.move(
        data.sourceSpaceId,
        data.noteId,
        data.sourceSpaceId,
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
      const data = await createMoveData();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.MOVE(data.sourceSpaceId, data.noteId),
        {
          body: JSON.stringify(body),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expectValue(response.status).toBe(400);
      expectValue((await NotesHelper.getByIdFromDb(data.noteId)).spaceId).toBe(
        data.sourceSpaceId,
      );
    });

    it("should reject a note from another source space", async ({ expect }) => {
      const data = await createMoveData();
      const anotherSourceId = await SpacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.move(
        anotherSourceId,
        data.noteId,
        data.targetSpaceId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
      expect((await NotesHelper.getByIdFromDb(data.noteId)).spaceId).toBe(
        data.sourceSpaceId,
      );
    });
  });
});
