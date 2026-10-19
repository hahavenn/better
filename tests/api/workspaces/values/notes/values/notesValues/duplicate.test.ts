import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.DUPLICATE(":workspaceId", ":noteId", ":noteValueId"),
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

    describe("createdAt & updatedAt", () => {
      it("should create the duplicate with fresh server-generated timestamps", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const original = await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);
        expect(response.body?.createdAt)._toBeISODate();
        expect(response.body?.updatedAt).toBe(response.body?.createdAt);
        expect(response.body?.createdAt).not.toBe(original.createdAt);
        expect(response.body?.id).not.toBe(original.id);
      });

      it("should cascade updatedAt to the parent note and workspace", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const noteBefore = await NotesHelper.getByIdFromDb(noteId);
        const workspaceBefore =
          await WorkspacesHelper.getByIdFromDb(workspaceId);

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // The note and workspace share one timestamp per operation — the
        // created duplicate's `updatedAt`
        const noteAfter = await NotesHelper.getByIdFromDb(noteId);
        const workspaceAfter =
          await WorkspacesHelper.getByIdFromDb(workspaceId);
        expect(noteAfter.updatedAt).toBe(response.body?.updatedAt);
        expect(workspaceAfter.updatedAt).toBe(response.body?.updatedAt);
        expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteBefore.updatedAt).getTime(),
        );
        expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
      });
    });

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const valuesBefore = await NotesValuesHelper.getByNoteId(noteId);

        const response = await ApiHelper.fetch(
          NOTES_VALUES_ENDPOINTS.DUPLICATE(workspaceId, noteId, noteValueId),
          {
            method: "POST",
          },
        );

        expect(response.status).toBe(401);
        expect(response.statusText).toBe("Unauthorized");

        const valuesAfter = await NotesValuesHelper.getByNoteId(noteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });

      it("should fail when workspace belongs to another user", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const valuesBefore = await NotesValuesHelper.getByNoteId(noteId);

        const { Cookie: foreignCookie } = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          noteId,
          noteValueId,
          foreignCookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Workspace not found");

        const valuesAfter = await NotesValuesHelper.getByNoteId(noteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });

      it("should fail when note belongs to another workspace", async ({
        expect,
      }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();
        const anotherWorkspaceId = await WorkspacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const valuesBefore = await NotesValuesHelper.getByNoteId(noteId);

        const response = await NotesValuesHelper.duplicate(
          anotherWorkspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");

        const valuesAfter = await NotesValuesHelper.getByNoteId(noteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });

      it("should fail when note value belongs to another note", async ({
        expect,
      }) => {
        const { noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const anotherNoteId = await NotesHelper.createOne(workspaceId, Cookie);
        const valuesBefore = await NotesValuesHelper.getByNoteId(anotherNoteId);

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          anotherNoteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");

        const valuesAfter = await NotesValuesHelper.getByNoteId(anotherNoteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });
    });

    describe("other", () => {
      it("should duplicate note value as a full copy in the same note", async ({
        expect,
      }) => {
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
            value: "Value to duplicate",
          },
        );

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // The duplicate fully repeats the original's content in the same
        // note, but gets a fresh identity
        expect(response.body?.complete).toBe(true);
        expect(response.body?.id)._toBeUUIDv4();
        expect(response.body?.id).not.toBe(noteValueId);
        expect(response.body?.noteId).toBe(noteId);
        expect(response.body?.type).toBe("text");
        expect(response.body?.value).toBe("Value to duplicate");

        // The response body matches the stored duplicate
        const duplicateFromDb = await NotesValuesHelper.getByIdFromDb(
          response.body?.id,
        );
        expect(duplicateFromDb).toStrictEqual(response.body);

        // The original stays untouched
        const originalFromDb =
          await NotesValuesHelper.getByIdFromDb(noteValueId);
        expect(originalFromDb.value).toBe("Value to duplicate");
        expect(originalFromDb.complete).toBe(true);
      });

      it("should place the duplicate last in the note's display order", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        await NotesValuesHelper.createOne(workspaceId, noteId, Cookie);

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // Values are displayed in ascending `createdAt` order — the
        // duplicate gets the greatest `createdAt`, so it goes last
        const values = await NotesValuesHelper.getByNoteId(noteId);
        expect(values.length).toBe(3);
        const duplicate = values.find((v) => v.id === response.body?.id);
        expect(duplicate).toBeDefined();
        for (const value of values) {
          expect(
            Date.parse(duplicate?.createdAt ?? "") >=
              Date.parse(value.createdAt),
          ).toBe(true);
        }
      });

      it("should fail with invalid workspace id", async ({ expect }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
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

        const response = await NotesValuesHelper.duplicate(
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

        const response = await NotesValuesHelper.duplicate(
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

        const response = await NotesValuesHelper.duplicate(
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

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");
      });

      it("should fail when note value doesn't exist", async ({ expect }) => {
        const { noteId, workspaceId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          workspaceId,
          noteId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");
      });
    });
  },
);
