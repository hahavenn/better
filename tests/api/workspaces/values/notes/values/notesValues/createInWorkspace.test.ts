import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(WORKSPACES_ENDPOINTS.CREATE, () => {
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
    it("shouldn't create workspace with note-value with not null id", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with note-value without id", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("value", () => {
    it("shouldn't create workspace with note-value without value", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "text",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Note 'value' must be string");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with note-value with incorrect value", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "text",
                value: 123,
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Note 'value' must be string");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("type", () => {
    it("shouldn't create workspace with note-value without type", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                noteId: null,
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Invalid note value 'type'");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with note-value with incorrect type", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "_incorrect_type",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Invalid note value 'type'");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("complete", () => {
    it("should create workspace with note-value with complete: true when note's canBeComplete is true", async ({
      expect,
    }) => {
      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null),
        complete: true,
        noteId: null,
        value: ApiHelper.generate(),
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(null, {
          canBeComplete: true,
        }),
        values: [
          noteValueToCreate,
        ],
        workspaceId: null,
      };

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const workspaceId = body.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      WorkspacesHelper.expectToMatch(toCreate, workspace);

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          workspaceId,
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

    it("should create workspace with note-value with complete: false when note's canBeComplete is false", async ({
      expect,
    }) => {
      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null),
        complete: false,
        noteId: null,
        value: ApiHelper.generate(),
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        values: [
          noteValueToCreate,
        ],
        workspaceId: null,
      };

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const workspaceId = body.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      WorkspacesHelper.expectToMatch(toCreate, workspace);

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          workspaceId,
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

    it("shouldn't create workspace with note-value with complete: true when note's canBeComplete is false", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: true,
                createdAt: null,
                id: null,
                noteId: null,
                type: "text",
                updatedAt: null,
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with note-value without complete", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                id: null,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with note-value with incorrect complete", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: "_incorrect",
                id: null,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("noteId", () => {
    it("shouldn't create workspace with note-value with not null noteId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                noteId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with note-value without noteId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("auth", () => {
    it("shouldn't create workspace with note-value without authorization", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusText).toBe("Unauthorized");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("other", () => {
    it("should create workspace with note with single note-value", async ({
      expect,
    }) => {
      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        noteId: null,
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        values: [
          noteValueToCreate,
        ],
        workspaceId: null,
      };

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const workspaceId = body.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      WorkspacesHelper.expectToMatch(toCreate, workspace);

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          workspaceId,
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

    it("should create workspace with note with multiple note-values in one request", async ({
      expect,
    }) => {
      const noteValueToCreate_1 = {
        ...NotesValuesHelper.createBaseData(null),
        noteId: null,
        value: ApiHelper.generate(),
      };
      const noteValueToCreate_2 = {
        ...NotesValuesHelper.createBaseData(null),
        noteId: null,
        value: ApiHelper.generate(),
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        values: [
          noteValueToCreate_1,
          noteValueToCreate_2,
        ],
        workspaceId: null,
      };

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const workspaceId = body.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      WorkspacesHelper.expectToMatch(toCreate, workspace);

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          workspaceId,
        },
        note,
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

    it("should create workspace with multiple notes with note-values", async ({
      expect,
    }) => {
      const noteValueToCreate_1 = {
        ...NotesValuesHelper.createBaseData(null),
        value: ApiHelper.generate(),
      };
      const noteValueToCreate_2 = {
        ...NotesValuesHelper.createBaseData(null),
        value: ApiHelper.generate(),
      };

      const noteToCreate_1 = {
        ...NotesHelper.createBaseData(),
        name: ApiHelper.generate(),
        values: [
          {
            ...noteValueToCreate_1,
            noteId: null,
          },
        ],
        workspaceId: null,
      };
      const noteToCreate_2 = {
        ...NotesHelper.createBaseData(),
        name: ApiHelper.generate(),
        values: [
          {
            ...noteValueToCreate_2,
            noteId: null,
          },
        ],
        workspaceId: null,
      };

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate_1,
          noteToCreate_2,
        ],
      });

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const workspaceId = body.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      WorkspacesHelper.expectToMatch(toCreate, workspace);

      const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesDb.length).toBe(2);

      const note_1 = notesDb.find((n) => n.name === noteToCreate_1.name);
      const note_2 = notesDb.find((n) => n.name === noteToCreate_2.name);
      if (!(note_1 && note_2)) {
        throw new Error("Note not found");
      }

      expect(note_1.afterId).toBeNull();
      expect(note_2.afterId).toBe(note_1.id);
      expect(note_1.id).not.toBe(note_2.id);

      NotesHelper.expectToMatch(
        {
          ...noteToCreate_1,
          workspaceId,
        },
        note_1,
      );
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_2,
          afterId: note_1.id,
          workspaceId,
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

    it("shouldn't create workspace with note-value with unexpected property", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            values: [
              {
                complete: false,
                createdAt: null,
                id: null,
                noteId: null,
                type: "text",
                unexpectedProperty: "unexpected",
                updatedAt: null,
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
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

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });
});
