import { beforeAll, describe, expect as expectValue, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(NOTES_ENDPOINTS.COPY(":workspaceId", ":noteId"), () => {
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
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const noteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      canBeComplete: true,
      name: "Source note",
    });
    await NotesValuesHelper.createOne(sourceWorkspaceId, noteId, Cookie, {
      complete: true,
      value: "Completed value",
    });
    await NotesValuesHelper.createOne(sourceWorkspaceId, noteId, Cookie, {
      complete: false,
      value: "Pending value",
    });

    return {
      noteId,
      sourceWorkspaceId,
    };
  }

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const { noteId, sourceWorkspaceId } = await createSourceNote();
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.COPY(sourceWorkspaceId, noteId),
        {
          body: JSON.stringify({
            targetWorkspaceId,
          }),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(
        await NotesHelper.getByWorkspaceId(targetWorkspaceId),
      ).toHaveLength(0);
    });

    it("should hide a target workspace owned by another user", async ({
      expect,
    }) => {
      const { noteId, sourceWorkspaceId } = await createSourceNote();
      const foreign = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        foreign.Cookie,
        foreign.user.id,
      );

      const response = await NotesHelper.copy(
        sourceWorkspaceId,
        noteId,
        targetWorkspaceId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
      expect(
        await NotesHelper.getByWorkspaceId(targetWorkspaceId),
      ).toHaveLength(0);
    });
  });

  describe("combined", () => {
    it("should copy full content as the first target note without changing the source", async ({
      expect,
    }) => {
      const { noteId, sourceWorkspaceId } = await createSourceNote();
      const sourceBefore = await NotesHelper.getByIdFromDb(noteId);
      const sourceValuesBefore = await NotesValuesHelper.getByNoteId(noteId);
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const previousFirstId = await NotesHelper.createOne(
        targetWorkspaceId,
        Cookie,
        {
          name: "Previous first",
        },
      );
      const previousSecondId = await NotesHelper.createOne(
        targetWorkspaceId,
        Cookie,
        {
          afterId: previousFirstId,
          name: "Previous second",
        },
      );
      const targetBefore =
        await WorkspacesHelper.getByIdFromDb(targetWorkspaceId);

      const response = await NotesHelper.copy(
        sourceWorkspaceId,
        noteId,
        targetWorkspaceId,
        Cookie,
      );

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        afterId: null,
        canBeComplete: true,
        name: "Source note",
        workspaceId: targetWorkspaceId,
      });
      expect(response.body?.id).not.toBe(noteId);
      expect(response.body?.createdAt)._toBeISODate();
      expect(response.body?.updatedAt).toBe(response.body?.createdAt);
      expect(response.body?.values).toHaveLength(2);
      expect(response.body?.values).toEqual([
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
      expect(response.body?.values[0]?.id).not.toBe(sourceValuesBefore[0]?.id);

      const targetNotes = await NotesHelper.getByWorkspaceId(targetWorkspaceId);
      expect(
        SharedNotesHelper.sortByAfterId(targetNotes).map((note) => note.id),
      ).toEqual([
        response.body?.id,
        previousFirstId,
        previousSecondId,
      ]);
      const previousFirst = await NotesHelper.getByIdFromDb(previousFirstId);
      expect(previousFirst.afterId).toBe(response.body?.id);

      const targetAfter =
        await WorkspacesHelper.getByIdFromDb(targetWorkspaceId);
      expect(targetAfter.updatedAt).toBe(response.body?.updatedAt);
      expect(targetAfter.updatedAt).not.toBe(targetBefore.updatedAt);

      expect(await NotesHelper.getByIdFromDb(noteId)).toEqual(sourceBefore);
      expect(await NotesValuesHelper.getByNoteId(noteId)).toEqual(
        sourceValuesBefore,
      );
    });
  });

  describe("other", () => {
    it("should reject the source workspace as the target", async ({
      expect,
    }) => {
      const { noteId, sourceWorkspaceId } = await createSourceNote();

      const response = await NotesHelper.copy(
        sourceWorkspaceId,
        noteId,
        sourceWorkspaceId,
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
      const { noteId, sourceWorkspaceId } = await createSourceNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.COPY(sourceWorkspaceId, noteId),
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

    it("should reject a note from another source workspace", async ({
      expect,
    }) => {
      const { noteId } = await createSourceNote();
      const anotherSourceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.copy(
        anotherSourceId,
        noteId,
        targetWorkspaceId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
    });
  });
});
