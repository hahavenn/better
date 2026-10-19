import { beforeAll, describe, it } from "vitest";

import type {
  NoteValueBase,
  NoteValueDataToUpdate,
} from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.PATCH(":workspaceId", ":noteId", ":noteValueId"),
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
      noteOverrides?: Parameters<typeof NotesHelper.createOne>[2],
    ) {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(
        workspaceId,
        Cookie,
        noteOverrides,
      );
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

    describe("id", () => {
      it("should fail with forbidden id property", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe('Unrecognized key: "id"');

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("value", () => {
      it("should update note value", async ({ expect }) => {
        const valueAfter: NoteValueBase["value"] = ApiHelper.generate();

        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            value: valueAfter,
          },
        );

        expect(response.status).toBe(204);

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        NotesValuesHelper.expectToMatch(
          NotesValuesHelper.createBaseData(noteId, {
            value: valueAfter,
          }),
          noteValueAfter,
        );
      });

      it("should fail with non-string value", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            value: 123,
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note 'value' must be string");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("complete", () => {
      it("should update note value complete", async ({ expect }) => {
        const value = ApiHelper.generate();

        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue(
            {
              value,
            },
            {
              canBeComplete: true,
            },
          );

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            complete: true,
          },
        );

        expect(response.status).toBe(204);

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        NotesValuesHelper.expectToMatch(
          NotesValuesHelper.createBaseData(noteId, {
            complete: true,
            value,
          }),
          noteValueAfter,
        );
      });

      it("should fail with complete: true when note's canBeComplete is false", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            complete: true,
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe(
          "Note value 'complete' can't be true when note's 'canBeComplete' is false",
        );

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail with non-boolean complete", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            complete: "_incorrect",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe(
          "Note value 'complete' must be boolean",
        );

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("noteId", () => {
      it("should fail with forbidden noteId property", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            noteId,
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe('Unrecognized key: "noteId"');

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("createdAt & updatedAt", () => {
      it("should update note value with provided updatedAt and cascade it to the parent note and workspace", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const updatedAt = "2026-04-26T15:49:30.472Z";
        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            updatedAt,
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(204);

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);
        expect(noteValueAfter.updatedAt).toBe(updatedAt);

        // One timestamp per operation cascades up the hierarchy
        const note = await NotesHelper.getByIdFromDb(noteId);
        const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
        expect(note.updatedAt).toBe(updatedAt);
        expect(workspace.updatedAt).toBe(updatedAt);
      });

      it("should set updatedAt to current time when not provided and cascade it to the parent note and workspace", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);
        const noteBefore = await NotesHelper.getByIdFromDb(noteId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(204);

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);
        expect(new Date(noteValueAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteValueBefore.updatedAt).getTime(),
        );

        // The note, workspace and value share one timestamp per operation
        const note = await NotesHelper.getByIdFromDb(noteId);
        const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
        expect(note.updatedAt).toBe(noteValueAfter.updatedAt);
        expect(workspace.updatedAt).toBe(noteValueAfter.updatedAt);
        expect(note.updatedAt).not.toBe(noteBefore.updatedAt);
      });

      it("should fail with invalid updatedAt", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            updatedAt: "123",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe(
          "Note value's updatedAt property must be ISO date string",
        );

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail with forbidden createdAt property", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            createdAt: "2026-04-26T15:49:30.472Z",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe('Unrecognized key: "createdAt"');

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await ApiHelper.fetch(
          NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
          {
            body: JSON.stringify({
              value: ApiHelper.generate(),
            }),
            method: "PATCH",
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

        const response = await ApiHelper.fetch(
          NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
          {
            body: JSON.stringify({
              value: ApiHelper.generate(),
            }),
            headers: {
              Cookie: foreignCookie,
            },
            method: "PATCH",
          },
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

        const response = await NotesValuesHelper.patch(
          anotherWorkspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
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

        const response = await NotesValuesHelper.patch(
          workspaceId,
          anotherNoteId,
          noteValueId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("combined", () => {
      it("should update note value with all allowed properties", async ({
        expect,
      }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue(undefined, {
            canBeComplete: true,
          });

        const toUpdate = {
          complete: true,
          value: ApiHelper.generate(),
        } satisfies NoteValueDataToUpdate;

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          toUpdate,
        );

        expect(response.status).toBe(204);

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        NotesValuesHelper.expectToMatch(
          NotesValuesHelper.createBaseData(noteId, toUpdate),
          noteValueAfter,
        );
      });
    });

    describe("other", () => {
      it("should fail without body", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await ApiHelper.fetch(
          NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
          {
            headers: {
              Cookie,
            },
            method: "PATCH",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe(
          "Invalid input: expected object, received undefined",
        );

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail with empty body", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {},
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("No data to update");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail with unexpected property", async ({ expect }) => {
        const { noteId, noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          noteValueId,
          Cookie,
          {
            unknownProperty: "unknown",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe('Unrecognized key: "unknownProperty"');

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail with invalid workspace id", async ({ expect }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.patch(
          "invalid_id",
          noteId,
          noteValueId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe(
          "Workspace's id must be uuid v4 string",
        );
      });

      it("should fail with invalid note id", async ({ expect }) => {
        const { noteValueId, workspaceId } =
          await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.patch(
          workspaceId,
          "invalid_id",
          noteValueId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail with invalid note value id", async ({ expect }) => {
        const { noteId, workspaceId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.patch(
          workspaceId,
          noteId,
          "invalid_id",
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail when workspace doesn't exist", async ({ expect }) => {
        const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

        const response = await NotesValuesHelper.patch(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteId,
          noteValueId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Workspace not found");
      });
    });
  },
);
