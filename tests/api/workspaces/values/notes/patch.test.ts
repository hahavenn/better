import { beforeAll, describe, it } from "vitest";

import type {
  NoteBase,
  NoteDataToCreate,
  NoteDataToUpdate,
} from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";
import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/workspaces/values/notes/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(NOTES_ENDPOINTS.PATCH.name, () => {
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

  async function createWorkspaceWithNote(
    overrides?: Partial<Omit<NoteDataToCreate, "workspaceId">>,
  ) {
    const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const { data } = await NotesHelper.create(
      workspaceId,
      {
        ...overrides,
        workspaceId,
      },
      Cookie,
    );

    return data;
  }

  describe("id", () => {
    it("should fail with forbidden id property", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "id"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("name", () => {
    it("should update note name", async ({ expect }) => {
      const nameAfter: NoteBase["name"] = ApiHelper.generate();

      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          name: nameAfter,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.workspaceId, {
          name: nameAfter,
        }),
        noteAfter,
      );
    });

    it("should update note name to null", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          name: null,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.workspaceId, {
          name: null,
        }),
        noteAfter,
      );
    });

    it("should fail with non-string name", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          name: 1,
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note name must be string");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with name longer than max", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          name: "n".repeat(MAX_NOTE_NAME_LENGTH + 1),
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("canBeComplete", () => {
    it("should update note canBeComplete", async ({ expect }) => {
      const name = ApiHelper.generate();
      const noteBefore = await createWorkspaceWithNote({
        name,
      });

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          canBeComplete: true,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.workspaceId, {
          canBeComplete: true,
          name,
        }),
        noteAfter,
      );
    });

    it("should reset complete of note's values when canBeComplete is updated to false", async ({
      expect,
    }) => {
      const noteBefore = await createWorkspaceWithNote({
        canBeComplete: true,
        values: [
          {
            ...NotesValuesHelper.createBaseData(null, {
              complete: true,
            }),
            noteId: null,
          },
          {
            ...NotesValuesHelper.createBaseData(null, {
              complete: false,
            }),
            noteId: null,
          },
        ],
      });

      const valuesBefore = await NotesValuesHelper.getByNoteId(noteBefore.id);
      expect(valuesBefore.length).toBe(2);

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          canBeComplete: false,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);
      expect(noteAfter.canBeComplete).toBe(false);

      // All the note's values lose their complete state within the same
      // operation (their updatedAt is set to the note's new timestamp)
      const valuesAfter = await NotesValuesHelper.getByNoteId(noteBefore.id);
      for (const value of valuesAfter) {
        expect(value.complete).toBe(false);
        expect(value.updatedAt).toBe(noteAfter.updatedAt);
      }
    });

    it("should fail with non-boolean canBeComplete", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          canBeComplete: "_incorrect",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note 'canBeComplete' must be boolean");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("values", () => {
    it("should fail with forbidden values property", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          values: [],
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "values"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("workspaceId", () => {
    it("should fail with forbidden workspaceId property", async ({
      expect,
    }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          workspaceId: noteBefore.workspaceId,
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "workspaceId"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("afterId", () => {
    it("should update note afterId", async ({ expect }) => {
      const name = ApiHelper.generate();

      const noteBefore = await createWorkspaceWithNote({
        name,
      });
      const { data: otherNote } = await NotesHelper.create(
        noteBefore.workspaceId,
        {
          workspaceId: noteBefore.workspaceId,
        },
        Cookie,
      );

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: otherNote.id,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.workspaceId, {
          afterId: otherNote.id,
          name,
        }),
        noteAfter,
      );
    });

    it("should update note afterId to null", async ({ expect }) => {
      const name = ApiHelper.generate();

      const otherNote = await createWorkspaceWithNote();
      const { data: noteBefore } = await NotesHelper.create(
        otherNote.workspaceId,
        {
          afterId: otherNote.id,
          name,
          workspaceId: otherNote.workspaceId,
        },
        Cookie,
      );

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: null,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(otherNote.workspaceId, {
          name,
        }),
        noteAfter,
      );
    });

    it("should fail with invalid afterId", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: "1",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when afterId equals noteId", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: noteBefore.id,
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Note's after id can't be same as noteId itself",
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should set note updatedAt to current time when not provided and cascade it to workspace", async ({
      expect,
    }) => {
      const noteBefore = await createWorkspaceWithNote();

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(
        noteBefore.workspaceId,
      );

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);
      expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
        new Date(noteBefore.updatedAt).getTime(),
      );

      // The note and its workspace share one timestamp per operation
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(
        noteBefore.workspaceId,
      );
      expect(workspaceAfter.updatedAt).toBe(noteAfter.updatedAt);
      expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    });

    it("should fail with invalid updatedAt", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          updatedAt: "123",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Note's updatedAt property must be ISO date string",
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with forbidden createdAt property", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          createdAt: "2026-04-26T15:49:30.472Z",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "createdAt"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.PATCH(noteBefore.workspaceId, noteBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const noteBefore = await createWorkspaceWithNote();

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.PATCH(noteBefore.workspaceId, noteBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          headers: {
            Cookie: foreignCookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when note belongs to another workspace", async ({
      expect,
    }) => {
      const workspaceId_1 = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        workspaceId_1,
        noteBefore.id,
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("combined", () => {
    it("should update note with all allowed properties", async ({ expect }) => {
      const name = ApiHelper.generate();

      const noteBefore = await createWorkspaceWithNote({
        name,
      });
      const { data: otherNote } = await NotesHelper.create(
        noteBefore.workspaceId,
        {
          workspaceId: noteBefore.workspaceId,
        },
        Cookie,
      );

      const toUpdate = {
        afterId: otherNote.id,
        canBeComplete: true,
        name: ApiHelper.generate(),
        updatedAt: "2026-04-26T15:49:30.472Z",
      } satisfies NoteDataToUpdate;

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        toUpdate,
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.workspaceId, toUpdate),
        noteAfter,
      );

      // The same timestamp cascades up to the parent workspace
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(
        noteBefore.workspaceId,
      );
      expect(workspaceAfter.updatedAt).toBe(toUpdate.updatedAt);
    });
  });

  describe("other", () => {
    it("should fail without body", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.PATCH(noteBefore.workspaceId, noteBefore.id),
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

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with empty body", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {},
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("No data to update");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with unexpected property", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
        {
          unknownProperty: "unknown",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "unknownProperty"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const response = await NotesHelper.patch(
        "invalid_id",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const response = await NotesHelper.patch(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.patch(
        workspaceId,
        "invalid_id",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.patch(
        workspaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
    });
  });
});
