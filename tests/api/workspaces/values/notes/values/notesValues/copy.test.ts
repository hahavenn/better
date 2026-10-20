import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.COPY(":workspaceId", ":noteId", ":noteValueId"),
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
      const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const sourceNoteId = await NotesHelper.createOne(
        sourceWorkspaceId,
        Cookie,
        {
          canBeComplete: true,
        },
      );
      const noteValueId = await NotesValuesHelper.createOne(
        sourceWorkspaceId,
        sourceNoteId,
        Cookie,
        {
          complete: true,
          value: "Copy me",
        },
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
      const sourceBefore = await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await NotesValuesHelper.copy(
        sourceWorkspaceId,
        sourceNoteId,
        noteValueId,
        Cookie,
        {
          targetNoteId,
          targetWorkspaceId,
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
      expect(
        (await WorkspacesHelper.getByIdFromDb(targetWorkspaceId)).updatedAt,
      ).toBe(response.body?.updatedAt);
    });

    it("rejects the source note as target", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);
      const noteValueId = await NotesValuesHelper.createOne(
        workspaceId,
        noteId,
        Cookie,
      );

      const response = await NotesValuesHelper.copy(
        workspaceId,
        noteId,
        noteValueId,
        Cookie,
        {
          targetNoteId: noteId,
          targetWorkspaceId: workspaceId,
        },
      );

      expect(response.status).toBe(400);
    });

    it("does not copy to another user's workspace", async ({ expect }) => {
      const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const sourceNoteId = await NotesHelper.createOne(
        sourceWorkspaceId,
        Cookie,
      );
      const noteValueId = await NotesValuesHelper.createOne(
        sourceWorkspaceId,
        sourceNoteId,
        Cookie,
      );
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

      const response = await NotesValuesHelper.copy(
        sourceWorkspaceId,
        sourceNoteId,
        noteValueId,
        Cookie,
        {
          targetNoteId,
          targetWorkspaceId,
        },
      );

      expect(response.status).toBe(404);
      expect(await NotesValuesHelper.getByNoteId(sourceNoteId)).toHaveLength(1);
      expect(await NotesValuesHelper.getByNoteId(targetNoteId)).toHaveLength(0);
    });
  },
);
