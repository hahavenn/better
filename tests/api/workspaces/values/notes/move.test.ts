import { beforeAll, describe, expect as expectValue, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(NOTES_ENDPOINTS.MOVE(":workspaceId", ":noteId"), () => {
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
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const sourcePredecessorId = await NotesHelper.createOne(
      sourceWorkspaceId,
      Cookie,
      {
        name: "Source predecessor",
      },
    );
    const noteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      afterId: sourcePredecessorId,
      canBeComplete: true,
      name: "Note to move",
    });
    const sourceFollowerId = await NotesHelper.createOne(
      sourceWorkspaceId,
      Cookie,
      {
        afterId: noteId,
        name: "Source follower",
      },
    );
    await NotesValuesHelper.createOne(sourceWorkspaceId, noteId, Cookie, {
      complete: true,
      value: "Preserved completed value",
    });
    await NotesValuesHelper.createOne(sourceWorkspaceId, noteId, Cookie, {
      complete: false,
      value: "Preserved pending value",
    });

    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const targetHeadId = await NotesHelper.createOne(
      targetWorkspaceId,
      Cookie,
      {
        name: "Target head",
      },
    );
    const targetFollowerId = await NotesHelper.createOne(
      targetWorkspaceId,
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
      sourceWorkspaceId,
      targetFollowerId,
      targetHeadId,
      targetWorkspaceId,
    };
  }

  describe("auth", () => {
    it("should fail without auth and leave the source unchanged", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const sourceBefore = await NotesHelper.getByIdFromDb(data.noteId);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.MOVE(data.sourceWorkspaceId, data.noteId),
        {
          body: JSON.stringify({
            targetWorkspaceId: data.targetWorkspaceId,
          }),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(await NotesHelper.getByIdFromDb(data.noteId)).toEqual(
        sourceBefore,
      );
    });

    it("should hide a target workspace owned by another user", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const foreign = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const foreignTargetId = await WorkspacesHelper.notes.createOne(
        foreign.Cookie,
        foreign.user.id,
      );

      const response = await NotesHelper.move(
        data.sourceWorkspaceId,
        data.noteId,
        foreignTargetId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
      expect((await NotesHelper.getByIdFromDb(data.noteId)).workspaceId).toBe(
        data.sourceWorkspaceId,
      );
    });
  });

  describe("combined", () => {
    it("should preserve identity and content while relinking both workspace orders", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const noteBefore = await NotesHelper.getByIdFromDb(data.noteId);
      const valuesBefore = await NotesValuesHelper.getByNoteId(data.noteId);

      const response = await NotesHelper.move(
        data.sourceWorkspaceId,
        data.noteId,
        data.targetWorkspaceId,
        Cookie,
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        afterId: null,
        canBeComplete: noteBefore.canBeComplete,
        createdAt: noteBefore.createdAt,
        id: data.noteId,
        name: noteBefore.name,
        workspaceId: data.targetWorkspaceId,
      });
      expect(response.body?.values).toEqual(valuesBefore);

      const moved = await NotesHelper.getByIdFromDb(data.noteId);
      expect(moved).toEqual({
        ...noteBefore,
        afterId: null,
        updatedAt: response.body?.updatedAt,
        workspaceId: data.targetWorkspaceId,
      });
      expect(await NotesValuesHelper.getByNoteId(data.noteId)).toEqual(
        valuesBefore,
      );

      const sourceNotes = await NotesHelper.getByWorkspaceId(
        data.sourceWorkspaceId,
      );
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

      const targetNotes = await NotesHelper.getByWorkspaceId(
        data.targetWorkspaceId,
      );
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

      const sourceWorkspace = await WorkspacesHelper.getByIdFromDb(
        data.sourceWorkspaceId,
      );
      const targetWorkspace = await WorkspacesHelper.getByIdFromDb(
        data.targetWorkspaceId,
      );
      expect(sourceWorkspace.updatedAt).toBe(moved.updatedAt);
      expect(targetWorkspace.updatedAt).toBe(moved.updatedAt);
    });
  });

  describe("other", () => {
    it("should reject the source workspace as the target", async ({
      expect,
    }) => {
      const data = await createMoveData();

      const response = await NotesHelper.move(
        data.sourceWorkspaceId,
        data.noteId,
        data.sourceWorkspaceId,
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Target workspace must be different from source workspace",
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
          targetWorkspaceId: "invalid",
        },
      ],
      [
        "unexpected property",
        {
          targetWorkspaceId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          unexpected: true,
        },
      ],
    ])("should reject an invalid body: %s", async (_name, body) => {
      const data = await createMoveData();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.MOVE(data.sourceWorkspaceId, data.noteId),
        {
          body: JSON.stringify(body),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expectValue(response.status).toBe(400);
      expectValue(
        (await NotesHelper.getByIdFromDb(data.noteId)).workspaceId,
      ).toBe(data.sourceWorkspaceId);
    });

    it("should reject a note from another source workspace", async ({
      expect,
    }) => {
      const data = await createMoveData();
      const anotherSourceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.move(
        anotherSourceId,
        data.noteId,
        data.targetWorkspaceId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
      expect((await NotesHelper.getByIdFromDb(data.noteId)).workspaceId).toBe(
        data.sourceWorkspaceId,
      );
    });
  });
});
