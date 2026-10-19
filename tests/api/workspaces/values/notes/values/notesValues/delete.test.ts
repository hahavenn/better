import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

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
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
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

    describe("auth", () => {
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

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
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

        const response = await NotesValuesHelper.delete(
          workspaceId,
          noteId,
          noteValueId,
          foreignCookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Workspace not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail when note belongs to another workspace", async ({
        expect,
      }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();
        const anotherWorkspaceId = await WorkspacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.delete(
          anotherWorkspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail when note value belongs to another note", async ({
        expect,
      }) => {
        const { noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const anotherNoteId = await NotesHelper.createOne(workspaceId, Cookie);
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.delete(
          workspaceId,
          anotherNoteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("createdAt & updatedAt", () => {
      it("should cascade updatedAt to the parent note and workspace", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const noteBefore = await NotesHelper.getByIdFromDb(noteId);
        const workspaceBefore =
          await WorkspacesHelper.getByIdFromDb(workspaceId);

        const response = await NotesValuesHelper.delete(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(204);

        // No request body on delete: the cascade timestamp is the current time.
        // The note and workspace share one timestamp per operation
        const noteAfter = await NotesHelper.getByIdFromDb(noteId);
        const workspaceAfter =
          await WorkspacesHelper.getByIdFromDb(workspaceId);
        expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteBefore.updatedAt).getTime(),
        );
        expect(workspaceAfter.updatedAt).toBe(noteAfter.updatedAt);
        expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
      });
    });

    describe("other", () => {
      it("should delete note value", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(204);

        await NotesValuesHelper.ensureNotInDb({
          id: noteValueId,
        });
      });

      it("should fail with invalid workspace id", async ({ expect }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          "invalid_id",
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe(
          "Workspace's id must be uuid v4 string",
        );
      });

      it("should fail with invalid note id", async ({ expect }) => {
        const { noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          workspaceId,
          "invalid_id",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail with invalid note value id", async ({ expect }) => {
        const { noteId, workspaceId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          workspaceId,
          noteId,
          "invalid_id",
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail when workspace doesn't exist", async ({ expect }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Workspace not found");
      });

      it("should fail when note doesn't exist", async ({ expect }) => {
        const { noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          workspaceId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");
      });
    });
  },
);
