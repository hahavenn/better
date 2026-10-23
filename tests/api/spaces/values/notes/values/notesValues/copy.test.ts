import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.COPY(":spaceId", ":noteId", ":noteValueId"),
  () => {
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

    it("copies authoritative content and normalizes completion for the target", async ({
      expect,
    }) => {
      const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
        canBeComplete: true,
      });
      const noteValueId = await NotesValuesHelper.createOne(
        sourceSpaceId,
        sourceNoteId,
        Cookie,
        {
          complete: true,
          value: "Copy me",
        },
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const targetNoteId = await NotesHelper.createOne(targetSpaceId, Cookie, {
        canBeComplete: false,
      });
      const sourceBefore = await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await NotesValuesHelper.copy(
        sourceSpaceId,
        sourceNoteId,
        noteValueId,
        Cookie,
        {
          targetNoteId,
          targetSpaceId,
        },
      );

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        complete: false,
        noteId: targetNoteId,
        type: sourceBefore.type,
        value: sourceBefore.value,
      });
      expect(response.body?.id).not.toBe(noteValueId);
      expect(response.body?.createdAt).not.toBe(sourceBefore.createdAt);
      expect(await NotesValuesHelper.getByIdFromDb(noteValueId)).toEqual(
        sourceBefore,
      );
      expect((await NotesHelper.getByIdFromDb(targetNoteId)).updatedAt).toBe(
        response.body?.updatedAt,
      );
      expect((await SpacesHelper.getByIdFromDb(targetSpaceId)).updatedAt).toBe(
        response.body?.updatedAt,
      );
    });

    it("rejects the source note as target", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const noteValueId = await NotesValuesHelper.createOne(
        spaceId,
        noteId,
        Cookie,
      );

      const response = await NotesValuesHelper.copy(
        spaceId,
        noteId,
        noteValueId,
        Cookie,
        {
          targetNoteId: noteId,
          targetSpaceId: spaceId,
        },
      );

      expect(response.status).toBe(400);
    });

    it("does not copy to another user's space", async ({ expect }) => {
      const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
      const noteValueId = await NotesValuesHelper.createOne(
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

      const response = await NotesValuesHelper.copy(
        sourceSpaceId,
        sourceNoteId,
        noteValueId,
        Cookie,
        {
          targetNoteId,
          targetSpaceId,
        },
      );

      expect(response.status).toBe(404);
      expect(await NotesValuesHelper.getByNoteId(sourceNoteId)).toHaveLength(1);
      expect(await NotesValuesHelper.getByNoteId(targetNoteId)).toHaveLength(0);
    });
  },
);
