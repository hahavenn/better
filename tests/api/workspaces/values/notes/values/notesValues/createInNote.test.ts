import { beforeAll, describe, it } from "vitest";

import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";
import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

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

  describe("id", () => {
    it("shouldn't create note with note-value with not null id", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        id: ApiHelper.generate(),
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        "Id of notes value to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with note-value without id", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const { id: _id, ...noteValueWithoutId } =
        NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueWithoutId,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        "Id of notes value to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("value", () => {
    it("shouldn't create note with note-value without value", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const { value: _value, ...noteValueWithoutValue } =
        NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueWithoutValue,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
      expect(createResponse.statusText).toBe("Note 'value' must be string");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with note-value with incorrect value", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null),
        value: 123,
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
      expect(createResponse.statusText).toBe("Note 'value' must be string");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("type", () => {
    it("shouldn't create note with note-value without type", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const { type: _type, ...noteValueWithoutType } =
        NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueWithoutType,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
      expect(createResponse.statusText).toBe("Invalid note value 'type'");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with note-value with incorrect type", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        type: "_incorrect_type",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
      expect(createResponse.statusText).toBe("Invalid note value 'type'");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("complete", () => {
    it("should create note with note-value with complete: true when note's canBeComplete is true", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(null, {
        complete: true,
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();

      const { data: note } = await NotesHelper.create(
        workspaceId,
        {
          workspaceId,
          canBeComplete: true,
          name: noteName,
          values: [
            {
              ...noteValueToCreate,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      NotesHelper.expectToMatch(
        {
          ...NotesHelper.createBaseData(workspaceId, {
            canBeComplete: true,
            name: noteName,
          }),
        },
        note,
      );

      const notesValuesDb = await NotesValuesHelper.getByNoteId(note.id);
      expect(notesValuesDb.length).toBe(1);

      const noteValue = notesValuesDb[0];
      if (!noteValue) {
        throw new Error("Note value not found");
      }
      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate,
          noteId: note.id,
        },
        noteValue,
      );
    });

    it("should create note with note-value with complete: false when note's canBeComplete is false", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();

      const { data: note } = await NotesHelper.create(
        workspaceId,
        {
          workspaceId,
          name: noteName,
          values: [
            {
              ...noteValueToCreate,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      NotesHelper.expectToMatch(
        {
          ...NotesHelper.createBaseData(workspaceId, {
            name: noteName,
          }),
        },
        note,
      );

      const notesValuesDb = await NotesValuesHelper.getByNoteId(note.id);
      expect(notesValuesDb.length).toBe(1);

      const noteValue = notesValuesDb[0];
      if (!noteValue) {
        throw new Error("Note value not found");
      }
      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate,
          noteId: note.id,
        },
        noteValue,
      );
    });

    it("shouldn't create note with note-value with complete: true when note's canBeComplete is false", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null),
        complete: true,
        value: ApiHelper.generate(),
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with note-value with incorrect complete", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        complete: "_incorrect",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        "Note value 'complete' must be boolean",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });
  });

  describe("noteId", () => {
    it("shouldn't create note with note-value with not null noteId", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        noteId: "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        "NoteId of note to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with note-value without noteId", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const { noteId: _noteId, ...noteValueWithoutNoteId } =
        NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueWithoutNoteId,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        "NoteId of note to create must be null",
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
        values: [],
      });
      const noteToCreate_2 = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
        tempId: "temp_note_2",
        values: [],
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
        {
          body: JSON.stringify([
            noteToCreate_1,
            noteToCreate_2,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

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

  describe("auth", () => {
    it("shouldn't create note with note-value without authorization", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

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

    it("shouldn't create note with note-value in another user's workspace", async ({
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

      const noteValueToCreate = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(foreignWorkspaceId, {
        name: noteName,
        values: [
          {
            ...noteValueToCreate,
            noteId: null,
          },
        ],
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(foreignWorkspaceId),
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

      expect(createResponse.status).toBe(404);
      expect(createResponse.statusText).toBe("Workspace not found");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId: foreignWorkspaceId,
      });
    });
  });

  describe("other", () => {
    it("should create single note with single note-value", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
      };

      const noteName = ApiHelper.generate();

      const { data: note } = await NotesHelper.create(
        workspaceId,
        {
          workspaceId,
          name: noteName,
          values: [
            {
              ...noteValueToCreate,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      NotesHelper.expectToMatch(
        {
          ...NotesHelper.createBaseData(workspaceId, {
            name: noteName,
          }),
        },
        note,
      );

      const notesValuesDb = await NotesValuesHelper.getByNoteId(note.id);
      expect(notesValuesDb.length).toBe(1);

      const noteValue = notesValuesDb[0];
      if (!noteValue) {
        throw new Error("Note value not found");
      }
      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate,
          noteId: note.id,
        },
        noteValue,
      );
    });

    it("should create note with multiple note-values in one request", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate_1 = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });
      const noteValueToCreate_2 = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const { data: note } = await NotesHelper.create(
        workspaceId,
        {
          workspaceId,
          name: ApiHelper.generate(),
          values: [
            {
              ...noteValueToCreate_1,
              noteId: null,
            },
            {
              ...noteValueToCreate_2,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      const notesValuesDb = await NotesValuesHelper.getByNoteId(note.id);
      expect(notesValuesDb.length).toBe(2);

      const noteValue_1 = notesValuesDb.find(
        (nv) => nv.value === noteValueToCreate_1.value,
      );
      const noteValue_2 = notesValuesDb.find(
        (nv) => nv.value === noteValueToCreate_2.value,
      );
      if (!(noteValue_1 && noteValue_2)) {
        throw new Error("Note value not found");
      }

      expect(noteValue_1.id).not.toBe(noteValue_2.id);
      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate_1,
          noteId: note.id,
        },
        noteValue_1,
      );
      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate_2,
          noteId: note.id,
        },
        noteValue_2,
      );
    });

    it("should create multiple notes with note-values in one request", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate_1 = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });
      const noteValueToCreate_2 = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteToCreate_1: NoteDataToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: ApiHelper.generate(),
        }),
        workspaceId,
        values: [
          {
            ...noteValueToCreate_1,
            noteId: null,
          },
        ],
      };
      const noteToCreate_2: NoteDataToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: ApiHelper.generate(),
        }),
        workspaceId,
        values: [
          {
            ...noteValueToCreate_2,
            noteId: null,
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
        {
          body: JSON.stringify([
            noteToCreate_1,
            noteToCreate_2,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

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
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_2,
          afterId: note_1.id,
        },
        note_2,
      );

      const notesValuesDb_1 = await NotesValuesHelper.getByNoteId(note_1.id);
      const notesValuesDb_2 = await NotesValuesHelper.getByNoteId(note_2.id);
      expect(notesValuesDb_1.length).toBe(1);
      expect(notesValuesDb_2.length).toBe(1);

      const noteValue_1 = notesValuesDb_1[0];
      const noteValue_2 = notesValuesDb_2[0];
      if (!(noteValue_1 && noteValue_2)) {
        throw new Error("Note value not found");
      }

      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate_1,
          noteId: note_1.id,
        },
        noteValue_1,
      );
      NotesValuesHelper.expectToMatch(
        {
          ...noteValueToCreate_2,
          noteId: note_2.id,
        },
        noteValue_2,
      );
    });

    it("shouldn't create note with note-value with unexpected property", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        user.id,
      );

      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        unexpectedProperty: "unexpected",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(workspaceId, {
          name: noteName,
        }),
        values: [
          noteValueToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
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
        'Unrecognized key: "unexpectedProperty"',
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        workspaceId,
      });
    });

    it("shouldn't create note with note-value with incorrect workspaceId in route", async ({
      expect,
    }) => {
      const noteValueToCreate = NotesValuesHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(
        "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
        {
          name: noteName,
          values: [
            {
              ...noteValueToCreate,
              noteId: null,
            },
          ],
        },
      );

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
        workspaceId: "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
      });
    });
  });
});
