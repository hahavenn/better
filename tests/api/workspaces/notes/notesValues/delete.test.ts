import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/notesValues.js";

import ApiHelper from "../../../../helpers/api/index.js";
import NotesHelper from "../../../../helpers/notes/index.js";
import NotesValuesHelper from "../../../../helpers/notesValues/index.js";
import UsersHelper from "../../../../helpers/users/index.js";
import WorkspacesHelper from "../../../../helpers/workspaces/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.DELETE(":workspaceId", ":noteId", ":noteValueId"),
  () => {
    let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
    let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

    beforeAll(async () => {
      const { Cookie: c, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      Cookie = c;
      userId = user.id;
    });

    async function createWorkspaceWithNoteValue(
      overrides?: Parameters<typeof NotesValuesHelper.createBaseData>[1],
    ) {
      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);
      const noteValueId = await NotesValuesHelper.createOne(
        workspaceId,
        noteId,
        Cookie,
        overrides,
      );

      return {
        noteId,
        noteValueId,
        workspaceId,
      };
    }

    function deleteNoteValue(
      workspaceId: string,
      noteId: string,
      noteValueId: string,
      cookie = Cookie,
    ) {
      return ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.DELETE(workspaceId, noteId, noteValueId),
        {
          headers: {
            Cookie: cookie,
          },
          method: "DELETE",
        },
      );
    }

    it("should delete note value", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();

      const response = await deleteNoteValue(workspaceId, noteId, noteValueId);

      expect(response.status).toBe(204);

      await NotesValuesHelper.ensureNotInDb({
        id: noteValueId,
      });
    });

    it("should fail without auth", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.DELETE(workspaceId, noteId, noteValueId),
        {
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

      const response = await deleteNoteValue("invalid_id", noteId, noteValueId);

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const { noteValueId, workspaceId } = await createWorkspaceWithNoteValue();

      const response = await deleteNoteValue(
        workspaceId,
        "invalid_id",
        noteValueId,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail with invalid note value id", async ({ expect }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNoteValue();

      const response = await deleteNoteValue(workspaceId, noteId, "invalid_id");

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

      const response = await deleteNoteValue(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        noteId,
        noteValueId,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await deleteNoteValue(
        workspaceId,
        noteId,
        noteValueId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const { noteValueId, workspaceId } = await createWorkspaceWithNoteValue();

      const response = await deleteNoteValue(
        workspaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        noteValueId,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
    });

    it("should fail when note belongs to another workspace", async ({
      expect,
    }) => {
      const { noteId, noteValueId } = await createWorkspaceWithNoteValue();
      const anotherWorkspaceId = await WorkspacesHelper.createOne(
        Cookie,
        userId,
      );
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await deleteNoteValue(
        anotherWorkspaceId,
        noteId,
        noteValueId,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail when note value belongs to another note", async ({
      expect,
    }) => {
      const { noteValueId, workspaceId } = await createWorkspaceWithNoteValue();
      const anotherNoteId = await NotesHelper.createOne(workspaceId, Cookie);
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await deleteNoteValue(
        workspaceId,
        anotherNoteId,
        noteValueId,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("NoteValue not found");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });
  },
);
