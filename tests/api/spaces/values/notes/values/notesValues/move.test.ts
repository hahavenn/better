import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.MOVE(":spaceId", ":noteId", ":noteValueId"),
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

    async function createSource() {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
      });
      const noteValueId = await NotesValuesHelper.createOne(
        spaceId,
        noteId,
        Cookie,
        {
          complete: true,
          value: "Move me",
        },
      );
      return {
        noteId,
        noteValueId,
        spaceId,
      };
    }

    it("moves identity and normalizes completion across spaces", async ({
      expect,
    }) => {
      const source = await createSource();
      const original = await NotesValuesHelper.getByIdFromDb(
        source.noteValueId,
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const targetNoteId = await NotesHelper.createOne(targetSpaceId, Cookie, {
        canBeComplete: false,
      });

      const response = await NotesValuesHelper.move(
        source.spaceId,
        source.noteId,
        source.noteValueId,
        Cookie,
        {
          targetNoteId,
          targetSpaceId,
        },
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        complete: false,
        createdAt: original.createdAt,
        id: original.id,
        noteId: targetNoteId,
        value: original.value,
      });
      expect(await NotesValuesHelper.getByNoteId(source.noteId)).toHaveLength(
        0,
      );
      expect((await NotesHelper.getByIdFromDb(source.noteId)).updatedAt).toBe(
        response.body?.updatedAt,
      );
      expect((await NotesHelper.getByIdFromDb(targetNoteId)).updatedAt).toBe(
        response.body?.updatedAt,
      );
    });

    it("atomically creates an untitled non-completable target note", async ({
      expect,
    }) => {
      const source = await createSource();
      const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesValuesHelper.move(
        source.spaceId,
        source.noteId,
        source.noteValueId,
        Cookie,
        {
          targetNoteId: null,
          targetSpaceId,
        },
      );

      expect(response.status).toBe(200);
      const targetNotes = await NotesHelper.getBySpaceId(targetSpaceId);
      expect(targetNotes).toHaveLength(1);
      expect(targetNotes[0]).toMatchObject({
        canBeComplete: false,
        name: null,
      });
      expect(response.body).toMatchObject({
        complete: false,
        id: source.noteValueId,
        noteId: targetNotes[0]?.id,
      });
    });

    it("does not move to another user's space", async ({ expect }) => {
      const source = await createSource();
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

      const response = await NotesValuesHelper.move(
        source.spaceId,
        source.noteId,
        source.noteValueId,
        Cookie,
        {
          targetNoteId,
          targetSpaceId,
        },
      );

      expect(response.status).toBe(404);
      expect(await NotesValuesHelper.getByNoteId(source.noteId)).toHaveLength(
        1,
      );
      expect(await NotesValuesHelper.getByNoteId(targetNoteId)).toHaveLength(0);
    });
  },
);
