import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.MOVE(":workspaceId", ":noteId", ":noteValueId"),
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
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
      });
      const noteValueId = await NotesValuesHelper.createOne(
        workspaceId,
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
        workspaceId,
      };
    }

    it("moves identity and normalizes completion across workspaces", async ({
      expect,
    }) => {
      const source = await createSource();
      const original = await NotesValuesHelper.getByIdFromDb(
        source.noteValueId,
      );
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const targetNoteId = await NotesHelper.createOne(
        targetWorkspaceId,
        Cookie,
        {
          canBeComplete: false,
        },
      );

      const response = await NotesValuesHelper.move(
        source.workspaceId,
        source.noteId,
        source.noteValueId,
        Cookie,
        {
          targetNoteId,
          targetWorkspaceId,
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
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesValuesHelper.move(
        source.workspaceId,
        source.noteId,
        source.noteValueId,
        Cookie,
        {
          targetNoteId: null,
          targetWorkspaceId,
        },
      );

      expect(response.status).toBe(200);
      const targetNotes = await NotesHelper.getByWorkspaceId(targetWorkspaceId);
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

    it("does not move to another user's workspace", async ({ expect }) => {
      const source = await createSource();
      const foreignUser = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        foreignUser.Cookie,
        foreignUser.user.id,
      );
      const targetNoteId = await NotesHelper.createOne(
        targetWorkspaceId,
        foreignUser.Cookie,
      );

      const response = await NotesValuesHelper.move(
        source.workspaceId,
        source.noteId,
        source.noteValueId,
        Cookie,
        {
          targetNoteId,
          targetWorkspaceId,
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
