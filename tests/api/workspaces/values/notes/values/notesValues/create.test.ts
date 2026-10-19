import { beforeAll, describe, it } from "vitest";

import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/create.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(`POST ${NOTES_VALUES_ENDPOINTS.CREATE(":workspaceId", ":noteId")}`, () => {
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

  describe("id", () => {
    it("shouldn't create note-value without id", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const { id: _id, ...noteValueWithoutId } =
        NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueWithoutId,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Id of notes value to create must be null",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueWithoutId.value,
      });
    });

    it("shouldn't create note-value with not null id", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        id: ApiHelper.generate(),
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Id of notes value to create must be null",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });
  });

  describe("value", () => {
    it("shouldn't create note-value without value", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const { value: _value, ...noteValueWithoutValue } =
        NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueWithoutValue,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Note 'value' must be string");

      const notesValuesDb = await NotesValuesHelper.getByNoteId(noteId);
      expect(notesValuesDb.length).toBe(0);
    });

    it("shouldn't create note-value with incorrect value", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId),
        value: 123,
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Note 'value' must be string");

      const notesValuesDb = await NotesValuesHelper.getByNoteId(noteId);
      expect(notesValuesDb.length).toBe(0);
    });
  });

  describe("type", () => {
    it("shouldn't create note-value without type", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const { type: _type, ...noteValueWithoutType } =
        NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueWithoutType,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Invalid note value 'type'");

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueWithoutType.value,
      });
    });

    it("shouldn't create note-value with incorrect type", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        type: "_incorrect_type",
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Invalid note value 'type'");

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });
  });

  describe("complete", () => {
    it("should create note-value with complete: true when note's canBeComplete is true", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
      });

      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        complete: true,
        value: ApiHelper.generate(),
      });

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }

      const noteValue = await NotesValuesHelper.getByIdFromDb(
        createdNoteValue.id,
      );

      NotesValuesHelper.expectToMatch(noteValueToCreate, noteValue);
    });

    it("should create note-value with complete: false when note's canBeComplete is false", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }

      const noteValue = await NotesValuesHelper.getByIdFromDb(
        createdNoteValue.id,
      );

      NotesValuesHelper.expectToMatch(noteValueToCreate, noteValue);
    });

    it("shouldn't create note-value with complete: true when note's canBeComplete is false", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        complete: true,
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });

    it("shouldn't create note-value without complete", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const { complete: _complete, ...noteValueWithoutComplete } =
        NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueWithoutComplete,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value 'complete' must be boolean",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueWithoutComplete.value,
      });
    });

    it("shouldn't create note-value with incorrect complete", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        complete: "_incorrect",
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value 'complete' must be boolean",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });
  });

  describe("noteId", () => {
    it("shouldn't create note-value without noteId", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const { noteId: _noteId, ...noteValueWithoutNoteId } =
        NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueWithoutNoteId,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's 'id' must be uuid v4 string",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueWithoutNoteId.value,
      });
    });

    it("shouldn't create note-value with noteId different from given", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const anotherNoteId = "ec300dde-1cd5-4607-8a7b-6bf598f0fb61";

      const noteValueToCreate = NotesValuesHelper.createBaseData(
        anotherNoteId,
        {
          value: ApiHelper.generate(),
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        `NoteValue's noteId '${anotherNoteId}' is different from given '${noteId}'`,
      );

      const notesValuesDb = await NotesValuesHelper.getByNoteId(noteId);
      expect(notesValuesDb.length).toBe(0);
    });

    it("shouldn't create note-value with noteId from another workspace", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const anotherWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const anotherNoteId = await NotesHelper.createOne(
        anotherWorkspaceId,
        Cookie,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(
        anotherNoteId,
        {
          value: ApiHelper.generate(),
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        `NoteValue's noteId '${anotherNoteId}' is different from given '${noteId}'`,
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });
  });

  describe("tempId", () => {
    it("should create note-values with tempId and map tempIds to created ids", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate_1 = {
        ...NotesValuesHelper.createBaseData(noteId),
        tempId: "temp_note_value_1",
        value: ApiHelper.generate(),
      };
      const noteValueToCreate_2 = {
        ...NotesValuesHelper.createBaseData(noteId),
        tempId: "temp_note_value_2",
        value: ApiHelper.generate(),
      };

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate_1,
          noteValueToCreate_2,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success.find(
        (s) => s.tempId === "temp_note_value_1",
      );
      const created_2 = body.success.find(
        (s) => s.tempId === "temp_note_value_2",
      );
      if (!(created_1 && created_2)) {
        throw new Error("Note values not created");
      }

      const noteValue_1 = await NotesValuesHelper.getByIdFromDb(created_1.id);
      const noteValue_2 = await NotesValuesHelper.getByIdFromDb(created_2.id);

      NotesValuesHelper.expectToMatch(noteValueToCreate_1, noteValue_1);
      NotesValuesHelper.expectToMatch(noteValueToCreate_2, noteValue_2);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create note-value with client-provided createdAt and updatedAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const createdAt = "2026-04-26T15:49:30.472Z";
      const updatedAt = "2026-04-26T15:49:31.000Z";
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt,
        updatedAt,
        value: ApiHelper.generate(),
      });

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }

      const noteValue = await NotesValuesHelper.getByIdFromDb(
        createdNoteValue.id,
      );
      expect(noteValue.createdAt).toBe(createdAt);
      expect(noteValue.updatedAt).toBe(updatedAt);
    });

    it("should set updatedAt to createdAt when only createdAt provided", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const createdAt = "2026-04-26T15:49:30.472Z";
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt,
        value: ApiHelper.generate(),
      });

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }

      const noteValue = await NotesValuesHelper.getByIdFromDb(
        createdNoteValue.id,
      );
      expect(noteValue.createdAt).toBe(createdAt);
      expect(noteValue.updatedAt).toBe(createdAt);
    });

    it("shouldn't create note-value with invalid createdAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const value = ApiHelper.generate();
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt: "123",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value's createdAt property must be ISO date string",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-value with createdAt without milliseconds", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const value = ApiHelper.generate();
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt: "2026-04-26T15:49:30Z",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value's createdAt property must be ISO date string",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-value with invalid updatedAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const value = ApiHelper.generate();
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        updatedAt: "123",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value's updatedAt property must be ISO date string",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-value with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const value = ApiHelper.generate();
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        updatedAt: "2026-04-26T15:49:30Z",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note value's updatedAt property must be ISO date string",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-value with updatedAt but without createdAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const value = ApiHelper.generate();
      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        createdAt: null,
        updatedAt: "2026-04-26T15:49:30.472Z",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Cannot specify updatedAt without createdAt",
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("should cascade updatedAt to the parent note and workspace", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }

      const noteValue = await NotesValuesHelper.getByIdFromDb(
        createdNoteValue.id,
      );
      const note = await NotesHelper.getByIdFromDb(noteId);
      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      // One timestamp per operation: the note and workspace get the last
      // created value's timestamp
      expect(note.updatedAt).toBe(noteValue.updatedAt);
      expect(workspace.updatedAt).toBe(noteValue.updatedAt);
    });
  });

  describe("auth", () => {
    it("shouldn't create note-value without authorization", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusText).toBe("Unauthorized");

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });

    it("shouldn't create note-value in another user's workspace", async ({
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

      const foreignNoteId = await NotesHelper.createOne(
        foreignWorkspaceId,
        foreignCookie,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(
        foreignNoteId,
        {
          value: ApiHelper.generate(),
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(foreignWorkspaceId, foreignNoteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(404);
      expect(createResponse.statusText).toBe("Workspace not found");

      await NotesValuesHelper.ensureNotInDb({
        noteId: foreignNoteId,
        value: noteValueToCreate.value,
      });
    });
  });

  describe("other", () => {
    it("should create single note-value", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(1);

      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }
      expect(createdNoteValue.tempId).toBeUndefined();

      const noteValue = await NotesValuesHelper.getByIdFromDb(
        createdNoteValue.id,
      );

      NotesValuesHelper.expectToMatch(noteValueToCreate, noteValue);
    });

    it("should create multiple note-values in one request", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate_1 = {
        ...NotesValuesHelper.createBaseData(noteId),
        value: ApiHelper.generate(),
      };
      const noteValueToCreate_2 = {
        ...NotesValuesHelper.createBaseData(noteId),
        value: ApiHelper.generate(),
      };

      const createResponse = await NotesValuesHelper.create(
        workspaceId,
        noteId,
        Cookie,
        [
          noteValueToCreate_1,
          noteValueToCreate_2,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NotesValuesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success[0];
      const created_2 = body.success[1];
      if (!(created_1 && created_2)) {
        throw new Error("Note values not created");
      }

      const noteValue_1 = await NotesValuesHelper.getByIdFromDb(created_1.id);
      const noteValue_2 = await NotesValuesHelper.getByIdFromDb(created_2.id);

      expect(noteValue_1.id).not.toBe(noteValue_2.id);
      NotesValuesHelper.expectToMatch(noteValueToCreate_1, noteValue_1);
      NotesValuesHelper.expectToMatch(noteValueToCreate_2, noteValue_2);
    });

    it("shouldn't create note-value with unexpected property", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        unexpectedProperty: "unexpected",
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });

    it("shouldn't create note-values with body not array", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify({}),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Expected data - array of notes values to create",
      );
    });

    it("shouldn't create note-value with incorrect workspaceId in route", async ({
      expect,
    }) => {
      const noteId = await NotesHelper.createOne(
        await WorkspacesHelper.notes.createOne(Cookie, user.id),
        Cookie,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE("incorrect_workspace_id", noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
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

      await NotesValuesHelper.ensureNotInDb({
        noteId,
        value: noteValueToCreate.value,
      });
    });

    it("shouldn't create note-value with incorrect noteId in route", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(
        "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
        {
          value: ApiHelper.generate(),
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, "incorrect_note_id"),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note's 'id' must be uuid v4 string",
      );
    });
  });
});
