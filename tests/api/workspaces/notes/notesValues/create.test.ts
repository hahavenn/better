import { beforeAll, describe, it } from "vitest";

import type { NotesCreateResponse } from "~~/shared/apiResponses/notes/create.js";
import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/notesValues/create.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/notes.js";
import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/notesValues.js";

import ApiHelper from "../../../../helpers/api/index.js";
import NotesHelper from "../../../../helpers/notes/index.js";
import NotesValuesHelper from "../../../../helpers/notesValues/index.js";
import UsersHelper from "../../../../helpers/users/index.js";
import WorkspacesHelper from "../../../../helpers/workspaces/index.js";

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

  async function createWorkspace() {
    const { data } = await WorkspacesHelper.create(
      [
        WorkspacesHelper.createBaseData(user.id),
      ],
      Cookie,
    );

    const workspaceId = data.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

    return workspaceId;
  }

  async function createNote(workspaceId: string) {
    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      name: ApiHelper.generate(),
    });

    const response = await ApiHelper.fetch(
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
    if (!response.ok) {
      throw new Error(response.statusText);
    }

    const body: NotesCreateResponse = await response.json();
    const createdNote = body.success[0];
    if (!createdNote) {
      throw new Error("Note not created");
    }

    return createdNote.id;
  }

  function createNotesValues(
    workspaceId: string,
    noteId: string,
    body: unknown,
  ) {
    return ApiHelper.fetch(NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId), {
      body: JSON.stringify(body),
      headers: {
        Cookie,
      },
      method: "POST",
    });
  }

  it("should create single note-value", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = NotesValuesHelper.createBaseData(noteId, {
      value: ApiHelper.generate(),
    });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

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

  it("should create note-values with tempId and map tempIds to created ids", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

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

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate_1,
      noteValueToCreate_2,
    ]);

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

  it("should create multiple note-values in one request", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate_1 = {
      ...NotesValuesHelper.createBaseData(noteId),
      value: ApiHelper.generate(),
    };
    const noteValueToCreate_2 = {
      ...NotesValuesHelper.createBaseData(noteId),
      value: ApiHelper.generate(),
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate_1,
      noteValueToCreate_2,
    ]);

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

  it("should create note-value with canBeComplete: true / complete: true", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId),
      canBeComplete: true,
      complete: true,
      value: ApiHelper.generate(),
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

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

  it("should create note-value with canBeComplete: false / complete: false", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId),
      canBeComplete: false,
      complete: false,
      value: ApiHelper.generate(),
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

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

  it("shouldn't create note-value with canBeComplete: false / complete: true", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId),
      canBeComplete: false,
      complete: true,
      value: ApiHelper.generate(),
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note value 'complete' can't be true when 'canBeComplete' is false",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-value without canBeComplete", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const { canBeComplete: _canBeComplete, ...noteValueWithoutCanBeComplete } =
      NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueWithoutCanBeComplete,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note value 'canBeComplete' must be boolean",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueWithoutCanBeComplete.value,
    });
  });

  it("shouldn't create note-value with incorrect canBeComplete", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      }),
      canBeComplete: "_incorrect",
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note value 'canBeComplete' must be boolean",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-value without complete", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const { complete: _complete, ...noteValueWithoutComplete } =
      NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueWithoutComplete,
    ]);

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
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      }),
      complete: "_incorrect",
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note value 'complete' must be boolean",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-value without id", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const { id: _id, ...noteValueWithoutId } = NotesValuesHelper.createBaseData(
      noteId,
      {
        value: ApiHelper.generate(),
      },
    );

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueWithoutId,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Id of notes value to create must be null",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueWithoutId.value,
    });
  });

  it("shouldn't create note-value without type", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const { type: _type, ...noteValueWithoutType } =
      NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueWithoutType,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Invalid note value 'type'");

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueWithoutType.value,
    });
  });

  it("shouldn't create note-value without noteId", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const { noteId: _noteId, ...noteValueWithoutNoteId } =
      NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueWithoutNoteId,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note's 'id' must be uuid v4 string",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueWithoutNoteId.value,
    });
  });

  it("shouldn't create note-value with incorrect type", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      }),
      type: "_incorrect_type",
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Invalid note value 'type'");

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-value without value", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const { value: _value, ...noteValueWithoutValue } =
      NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueWithoutValue,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Note 'value' must be string");

    const notesValuesDb = await NotesValuesHelper.getByNoteId(noteId);
    expect(notesValuesDb.length).toBe(0);
  });

  it("shouldn't create note-value with incorrect value", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId),
      value: 123,
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Note 'value' must be string");

    const notesValuesDb = await NotesValuesHelper.getByNoteId(noteId);
    expect(notesValuesDb.length).toBe(0);
  });

  it("shouldn't create note-value with not null id", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      }),
      id: ApiHelper.generate(),
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Id of notes value to create must be null",
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-value with noteId different from given", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const anotherNoteId = "ec300dde-1cd5-4607-8a7b-6bf598f0fb61";

    const noteValueToCreate = NotesValuesHelper.createBaseData(anotherNoteId, {
      value: ApiHelper.generate(),
    });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      `NoteValue's noteId '${anotherNoteId}' is different from given '${noteId}'`,
    );

    const notesValuesDb = await NotesValuesHelper.getByNoteId(noteId);
    expect(notesValuesDb.length).toBe(0);
  });

  it("shouldn't create note-value with unexpected property", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const noteValueToCreate = {
      ...NotesValuesHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      }),
      unexpectedProperty: "unexpected",
    };

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      'Unrecognized key: "unexpectedProperty"',
    );

    await NotesValuesHelper.ensureNotInDb({
      noteId,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-values with body not array", async ({ expect }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const createResponse = await createNotesValues(workspaceId, noteId, {});

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Expected data - array of notes values to create",
    );
  });

  it("shouldn't create note-value without authorization", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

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

  it("shouldn't create note-value with incorrect workspaceId in route", async ({
    expect,
  }) => {
    const noteId = await createNote(await createWorkspace());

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

  it("shouldn't create note-value in another user's workspace", async ({
    expect,
  }) => {
    const { user: foreignUser, Cookie: foreignCookie } =
      await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

    const { data: foreignData } = await WorkspacesHelper.create(
      [
        WorkspacesHelper.createBaseData(foreignUser.id),
      ],
      foreignCookie,
    );
    const foreignWorkspaceId = foreignData.success[0]?.id;
    if (!foreignWorkspaceId) {
      throw new Error("Workspace not created");
    }

    const foreignNoteToCreate = NotesHelper.createBaseData(foreignWorkspaceId, {
      name: ApiHelper.generate(),
    });

    const foreignNoteCreateResponse = await ApiHelper.fetch(
      NOTES_ENDPOINTS.CREATE(foreignWorkspaceId),
      {
        body: JSON.stringify([
          foreignNoteToCreate,
        ]),
        headers: {
          Cookie: foreignCookie,
        },
        method: "POST",
      },
    );
    expect(foreignNoteCreateResponse.status).toBe(201);

    const foreignNotesDb =
      await NotesHelper.getByWorkspaceId(foreignWorkspaceId);
    const foreignNote = foreignNotesDb.find(
      (n) => n.name === foreignNoteToCreate.name,
    );
    if (!foreignNote) {
      throw new Error("Note not found");
    }

    const noteValueToCreate = NotesValuesHelper.createBaseData(foreignNote.id, {
      value: ApiHelper.generate(),
    });

    const createResponse = await createNotesValues(
      foreignWorkspaceId,
      foreignNote.id,
      [
        noteValueToCreate,
      ],
    );

    expect(createResponse.status).toBe(404);
    expect(createResponse.statusText).toBe("Workspace not found");

    await NotesValuesHelper.ensureNotInDb({
      noteId: foreignNote.id,
      value: noteValueToCreate.value,
    });
  });

  it("shouldn't create note-value with incorrect noteId in route", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();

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

  it("shouldn't create note-value with noteId from another workspace", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const noteId = await createNote(workspaceId);

    const anotherWorkspaceId = await createWorkspace();
    const anotherNoteId = await createNote(anotherWorkspaceId);

    const noteValueToCreate = NotesValuesHelper.createBaseData(anotherNoteId, {
      value: ApiHelper.generate(),
    });

    const createResponse = await createNotesValues(workspaceId, noteId, [
      noteValueToCreate,
    ]);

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
