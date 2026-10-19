import { beforeAll, describe, it } from "vitest";

import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";
import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/workspaces/values/notes/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(`POST ${NOTES_ENDPOINTS.CREATE(":workspaceId")}`, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    user = u;
    Cookie = c;
  });

  function createNotes(workspaceId: string, notes: unknown) {
    return ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(workspaceId), {
      body: JSON.stringify(notes),
      headers: {
        Cookie,
      },
      method: "POST",
    });
  }

  describe("id", () => {
    it("shouldn't create note with incorrect id", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        id: "incorrect_id",
      };

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Id of note to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("name", () => {
    it("should create note with null name", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: null,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      expect(note.name).toBeNull();
    });

    it("shouldn't create note without name", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const { name: _name, ...noteWithoutName } =
        NotesHelper.createBaseData(workspaceId);

      const createResponse = await createNotes(workspaceId, [
        noteWithoutName,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Note name must be string");

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(0);
    });

    it("shouldn't create note with incorrect name", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId),
        name: 1,
      };

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Note name must be string");

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(0);
    });

    it("shouldn't create note with name longer than max", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = "n".repeat(MAX_NOTE_NAME_LENGTH + 1);
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: noteName,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("canBeComplete", () => {
    it("shouldn't create note without canBeComplete", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const { canBeComplete: _canBeComplete, ...noteWithoutCanBeComplete } =
        NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        });

      const createResponse = await createNotes(workspaceId, [
        noteWithoutCanBeComplete,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note 'canBeComplete' must be boolean",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with incorrect canBeComplete", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        canBeComplete: "_incorrect",
      };

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note 'canBeComplete' must be boolean",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("values", () => {
    it("shouldn't create note without values", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const { values: _values, ...noteWithoutValues } =
        NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        });

      const createResponse = await createNotes(workspaceId, [
        noteWithoutValues,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's values must be NotesValues to create",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("workspaceId", () => {
    it("shouldn't create note without workspaceId", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const { workspaceId: _workspaceId, ...noteWithoutWorkspaceId } =
        NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        });

      const createResponse = await createNotes(workspaceId, [
        noteWithoutWorkspaceId,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's id must be uuid v4 string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with workspaceId different from given", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const anotherWorkspaceId = "ec300de8-1cd5-4607-8a7b-6bf598f0fb61";

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(anotherWorkspaceId, {
        name: noteName,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        `Note's workspaceId '${anotherWorkspaceId}' is different from given '${workspaceId}'`,
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("afterId", () => {
    it("should create note with set afterId", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate_1 = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse_1 = await createNotes(workspaceId, [
        noteToCreate_1,
      ]);
      expect(createResponse_1.status).toBe(201);

      const body_1: NotesCreateResponse = await createResponse_1.json();
      const noteId_1 = body_1.success[0]?.id;
      if (!noteId_1) {
        throw new Error("Note not created");
      }

      const noteToCreate_2 = NotesHelper.createBaseData(workspaceId, {
        afterId: noteId_1,
        name: ApiHelper.generate(),
      });

      const createResponse_2 = await createNotes(workspaceId, [
        noteToCreate_2,
      ]);
      expect(createResponse_2.status).toBe(201);

      const body_2: NotesCreateResponse = await createResponse_2.json();
      const noteId_2 = body_2.success[0]?.id;
      if (!noteId_2) {
        throw new Error("Note not created");
      }

      const note_2 = await NotesHelper.getByIdFromDb(noteId_2);
      expect(note_2.afterId).toBe(noteId_1);
    });

    it("should create note with null afterId", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        afterId: null,
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      NotesHelper.expectToMatch(noteToCreate, note);
      expect(note.afterId).toBeNull();
    });

    it("shouldn't create note with incorrect afterId", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        afterId: "incorrect_afterId",
        name: noteName,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's 'id' must be uuid v4 string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("tempId", () => {
    it("should create notes with tempId and map tempIds to created ids", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate_1 = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
        tempId: "temp_note_1",
      });
      const noteToCreate_2 = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
        tempId: "temp_note_2",
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate_1,
        noteToCreate_2,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success.find((s) => s.tempId === "temp_note_1");
      const created_2 = body.success.find((s) => s.tempId === "temp_note_2");
      if (!(created_1 && created_2)) {
        throw new Error("Notes not created");
      }

      const note_1 = await NotesHelper.getByIdFromDb(created_1.id);
      const note_2 = await NotesHelper.getByIdFromDb(created_2.id);

      NotesHelper.expectToMatch(noteToCreate_1, note_1);
      NotesHelper.expectToMatch(noteToCreate_2, note_2);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create note with client-provided createdAt and updatedAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const createdAt = "2026-04-26T15:49:30.472Z";
      const updatedAt = "2026-04-26T15:49:31.000Z";
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt,
        name: ApiHelper.generate(),
        updatedAt,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      expect(note.createdAt).toBe(createdAt);
      expect(note.updatedAt).toBe(updatedAt);
    });

    it("should set updatedAt to createdAt when only createdAt provided", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const createdAt = "2026-04-26T15:49:30.472Z";
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt,
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      expect(note.createdAt).toBe(createdAt);
      expect(note.updatedAt).toBe(createdAt);
    });

    it("shouldn't create note with invalid createdAt", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt: "123",
        name: noteName,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's createdAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with createdAt without milliseconds", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt: "2026-04-26T15:49:30Z",
        name: noteName,
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's createdAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with invalid updatedAt", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        name: noteName,
        updatedAt: "123",
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's updatedAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        name: noteName,
        updatedAt: "2026-04-26T15:49:30Z",
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's updatedAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with updatedAt but without createdAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        createdAt: null,
        name: noteName,
        updatedAt: "2026-04-26T15:49:30.472Z",
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Cannot specify updatedAt without createdAt",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("should cascade updatedAt to workspace when creating note in existing workspace", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      // One timestamp per operation: the workspace gets the last created
      // note's timestamp
      expect(workspace.updatedAt).toBe(note.updatedAt);
    });
  });

  describe("auth", () => {
    it("shouldn't create note without authorization", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: noteName,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          method: "POST",
        },
      );
      expect(createResponse.status).toBe(401);
      expect(createResponse.statusText).toBe("Unauthorized");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note in another user's workspace", async ({
      expect,
    }) => {
      const { user: foreignUser, Cookie: foreignCookie } =
        await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

      const foreignWorkspaceId = await WorkspacesHelper.notes.createOne(
        foreignCookie,
        foreignUser.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(foreignWorkspaceId, {
        name: noteName,
      });

      const createResponse = await createNotes(foreignWorkspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(404);
      expect(createResponse.statusText).toBe("Workspace not found");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId: foreignWorkspaceId,
      });
    });
  });

  describe("combined", () => {
    it("should create note with canBeComplete: true and completed values", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        canBeComplete: true,
        name: ApiHelper.generate(),
        values: [
          {
            ...NotesValuesHelper.createBaseData(null, {
              complete: true,
            }),
            noteId: null,
          },
        ],
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      NotesHelper.expectToMatch(noteToCreate, note);
    });

    it("shouldn't create note with completed value when note's canBeComplete is false", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        canBeComplete: false,
        name: noteName,
        values: [
          {
            ...NotesValuesHelper.createBaseData(null, {
              complete: true,
            }),
            noteId: null,
          },
        ],
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("other", () => {
    it("should create single note", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(1);

      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }
      expect(createdNote.tempId).toBeUndefined();

      const note = await NotesHelper.getByIdFromDb(createdNote.id);

      NotesHelper.expectToMatch(noteToCreate, note);
    });

    it("should create multiple notes in one request", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteToCreate_1 = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });
      const noteToCreate_2 = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(workspaceId, [
        noteToCreate_1,
        noteToCreate_2,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success[0];
      const created_2 = body.success[1];
      if (!(created_1 && created_2)) {
        throw new Error("Notes not created");
      }

      const note_1 = await NotesHelper.getByIdFromDb(created_1.id);
      const note_2 = await NotesHelper.getByIdFromDb(created_2.id);

      expect(note_1.afterId).toBeNull();
      expect(note_2.afterId).toBe(note_1.id);
      expect(note_1.id).not.toBe(note_2.id);

      NotesHelper.expectToMatch(noteToCreate_1, note_1);
      NotesHelper.expectToMatch(noteToCreate_2, note_2);
    });

    it("shouldn't create note with unexpected property", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        unexpectedProperty: "unexpected",
      };

      const createResponse = await createNotes(workspaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create notes with body not array", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const createResponse = await createNotes(workspaceId, {});
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Expected data - array of notes to create",
      );

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(0);
    });

    it("shouldn't create note with incorrect workspaceId in route", async ({
      expect,
    }) => {
      const noteName = ApiHelper.generate();
      const workspaceId = "ec300de8-1cd5-4607-8a7b-6bf598f0fb61";
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: noteName,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE("incorrect_workspace_id"),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's id must be uuid v4 string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });
});
