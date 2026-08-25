import { beforeAll, describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";

import {
  MAX_NOTE_NAME_LENGTH,
  NOTES_ENDPOINTS,
} from "~~/shared/constants/notes.js";
import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import NotesHelper from "../../../helpers/notes/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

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

  it("should create workspace with single note", async ({ expect }) => {
    const noteToCreate = {
      ...NotesHelper.createBaseData(),
      workspaceId: null,
    };

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name: ApiHelper.generate(),
      values: [
        noteToCreate,
      ],
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);

    const workspaceId = body.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    expect(notesDb.length).toBe(1);

    const note = notesDb[0];
    expect(note?.workspaceId).toBe(workspaceId);
    expect(note?.afterId).toBeNull();
    expect(note?.name).toBe(noteToCreate.name);
    expect(note?.id)._toBeUUIDv4();
  });

  it("should create workspace with multiple notes in one request", async ({
    expect,
  }) => {
    const noteToCreate_1 = {
      ...NotesHelper.createBaseData(),
      name: ApiHelper.generate(),
      workspaceId: null,
    };
    const noteToCreate_2 = {
      ...NotesHelper.createBaseData(),
      name: ApiHelper.generate(),
      workspaceId: null,
    };

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name: ApiHelper.generate(),
      values: [
        noteToCreate_1,
        noteToCreate_2,
      ],
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);

    const workspaceId = body.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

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

    expect(note_1.id)._toBeUUIDv4();
    expect(note_2.id)._toBeUUIDv4();
    expect(note_1.workspaceId).toBe(workspaceId);
    expect(note_2.workspaceId).toBe(workspaceId);
    expect(note_1.name).toBe(noteToCreate_1.name);
    expect(note_2.name).toBe(noteToCreate_2.name);
  });

  it("should create workspace with note with null name", async ({ expect }) => {
    const noteToCreate = {
      ...NotesHelper.createBaseData(),
      name: null,
      workspaceId: null,
    };

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name: ApiHelper.generate(),
      values: [
        noteToCreate,
      ],
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);

    const workspaceId = body.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    expect(notesDb.length).toBe(1);
    expect(notesDb[0]?.name).toBeNull();
  });

  it("shouldn't create workspace with note with name longer than max", async ({
    expect,
  }) => {
    const name = "n".repeat(MAX_NOTE_NAME_LENGTH + 1);

    const noteToCreate = {
      ...NotesHelper.createBaseData(),
      name,
      workspaceId: null,
    };

    const workspaceName = ApiHelper.generate();

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name: workspaceName,
      }),
      values: [
        noteToCreate,
      ],
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    );

    await WorkspacesHelper.ensureNotInDb({
      name: workspaceName,
    });
  });

  it("shouldn't create workspace with note without name", async ({
    expect,
  }) => {
    const name = ApiHelper.generate();

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      values: [
        {
          afterId: null,
          id: null,
          values: [],
          workspaceId: null,
        },
      ],
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Note name must be string");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace with note with not null workspaceId", async ({
    expect,
  }) => {
    const name = ApiHelper.generate();

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      values: [
        {
          ...NotesHelper.createBaseData(),
          workspaceId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        },
      ],
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note's workspaceId must be null when creating note inside workspace",
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace with note with not null id", async ({
    expect,
  }) => {
    const name = ApiHelper.generate();

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      values: [
        {
          ...NotesHelper.createBaseData(),
          id: ApiHelper.generate(),
          workspaceId: null,
        },
      ],
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Id of note to create must be null");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace with note with unexpected property", async ({
    expect,
  }) => {
    const name = ApiHelper.generate();

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      values: [
        {
          ...NotesHelper.createBaseData(),
          unexpectedProperty: "unexpected",
          workspaceId: null,
        },
      ],
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      'Unrecognized key: "unexpectedProperty"',
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
});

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

  function createNotes(workspaceId: string, notes: unknown) {
    return ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(workspaceId), {
      body: JSON.stringify(notes),
      headers: {
        Cookie,
      },
      method: "POST",
    });
  }

  it("should create single note", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      name: ApiHelper.generate(),
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);

    expect(createResponse.status).toBe(201);

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    expect(notesDb.length).toBe(1);

    const note = notesDb[0];
    expect(note?.name).toBe(noteToCreate.name);
    expect(note?.workspaceId).toBe(workspaceId);
    expect(note?.afterId).toBeNull();
    expect(note?.id)._toBeUUIDv4();
  });

  it("should create multiple notes in one request", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const notesToCreate = [
      NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      }),
      NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      }),
    ];

    const createResponse = await createNotes(workspaceId, notesToCreate);

    expect(createResponse.status).toBe(201);

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    expect(notesDb.length).toBe(2);

    const note_1 = notesDb.find((n) => n.name === notesToCreate[0]?.name);
    const note_2 = notesDb.find((n) => n.name === notesToCreate[1]?.name);
    if (!(note_1 && note_2)) {
      throw new Error("Note not found");
    }

    expect(note_1.afterId).toBeNull();
    expect(note_2.afterId).toBe(note_1.id);
    expect(note_1.id).not.toBe(note_2.id);

    expect(note_1.id)._toBeUUIDv4();
    expect(note_2.id)._toBeUUIDv4();
    expect(note_1.workspaceId).toBe(workspaceId);
    expect(note_2.workspaceId).toBe(workspaceId);
    expect(note_1.name).toBe(notesToCreate[0]?.name);
    expect(note_2.name).toBe(notesToCreate[1]?.name);
  });

  it("should create note with set afterId", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate_1 = NotesHelper.createBaseData(workspaceId, {
      name: ApiHelper.generate(),
    });

    const createResponse_1 = await createNotes(workspaceId, [
      noteToCreate_1,
    ]);
    expect(createResponse_1.status).toBe(201);

    const notesDb_1 = await NotesHelper.getByWorkspaceId(workspaceId);
    const note_1 = notesDb_1.find((n) => n.name === noteToCreate_1.name);
    if (!note_1) {
      throw new Error("Note not found");
    }
    expect(note_1.afterId).toBeNull();

    const noteToCreate_2 = NotesHelper.createBaseData(workspaceId, {
      afterId: note_1.id,
      name: ApiHelper.generate(),
    });

    const createResponse_2 = await createNotes(workspaceId, [
      noteToCreate_2,
    ]);
    expect(createResponse_2.status).toBe(201);

    const notesDb_2 = await NotesHelper.getByWorkspaceId(workspaceId);
    const note_2 = notesDb_2.find((n) => n.name === noteToCreate_2.name);
    if (!note_2) {
      throw new Error("Note not found");
    }
    expect(note_2.afterId).toBe(note_1.id);
  });

  it("should create note with null name", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      name: null,
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);

    expect(createResponse.status).toBe(201);

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    expect(notesDb.length).toBe(1);
    expect(notesDb[0]?.name).toBeNull();
  });

  it("shouldn't create note with name longer than max", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      name: "n".repeat(MAX_NOTE_NAME_LENGTH + 1),
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    );

    await NotesHelper.ensureNotInDb({
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("should create note with null afterId", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      afterId: null,
      name: ApiHelper.generate(),
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(201);

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    const note = notesDb[0];
    expect(note?.afterId).toBeNull();
    expect(note?.name).toBe(noteToCreate.name);
  });

  it("shouldn't create note without name", async ({ expect }) => {
    const workspaceId = await createWorkspace();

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
    const workspaceId = await createWorkspace();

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

  it("shouldn't create note with name longer than max", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      name: "n".repeat(MAX_NOTE_NAME_LENGTH + 1),
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    );

    await NotesHelper.ensureNotInDb({
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create note without workspaceId", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const { workspaceId: _workspaceId, ...noteWithoutWorkspaceId } =
      NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

    const createResponse = await createNotes(workspaceId, [
      noteWithoutWorkspaceId,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's id must be uuid v4 string",
    );

    await NotesHelper.ensureNotInDb({
      name: noteWithoutWorkspaceId.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create note with workspaceId different from given", async ({
    expect,
  }) => {
    const workspaceId = await createWorkspace();
    const anotherWorkspaceId = "ec300de8-1cd5-4607-8a7b-6bf598f0fb61";

    const noteToCreate = NotesHelper.createBaseData(anotherWorkspaceId, {
      name: ApiHelper.generate(),
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      `Note's workspaceId '${anotherWorkspaceId}' is different from given '${workspaceId}'`,
    );

    await NotesHelper.ensureNotInDb({
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create note with incorrect id", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = {
      ...NotesHelper.createBaseData(workspaceId),
      id: "incorrect_id",
    };

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Id of note to create must be null");

    await NotesHelper.ensureNotInDb({
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create note with incorrect afterId", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      afterId: "incorrect_afterId",
      name: ApiHelper.generate(),
    });

    const createResponse = await createNotes(workspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note's 'id' must be uuid v4 string",
    );

    await NotesHelper.ensureNotInDb({
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create note without values", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const { values: _values, ...noteWithoutValues } =
      NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

    const createResponse = await createNotes(workspaceId, [
      noteWithoutValues,
    ]);
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Note's values must be NotesValues to create",
    );

    await NotesHelper.ensureNotInDb({
      name: noteWithoutValues.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create note with unexpected property", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = {
      ...NotesHelper.createBaseData(workspaceId),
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
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId,
    });
  });

  it("shouldn't create notes with body not array", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const createResponse = await createNotes(workspaceId, {});
    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Expected data - array of notes to create",
    );

    const notesDb = await NotesHelper.getByWorkspaceId(workspaceId);
    expect(notesDb.length).toBe(0);
  });

  it("shouldn't create note without authorization", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const noteToCreate = NotesHelper.createBaseData(workspaceId, {
      name: ApiHelper.generate(),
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
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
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

    const noteToCreate = NotesHelper.createBaseData(foreignWorkspaceId, {
      name: ApiHelper.generate(),
    });

    const createResponse = await createNotes(foreignWorkspaceId, [
      noteToCreate,
    ]);
    expect(createResponse.status).toBe(404);
    expect(createResponse.statusText).toBe("Workspace not found");

    await NotesHelper.ensureNotInDb({
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId: foreignWorkspaceId,
    });
  });

  it("shouldn't create note with incorrect workspaceId in route", async ({
    expect,
  }) => {
    const noteToCreate = NotesHelper.createBaseData(
      "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      {
        name: ApiHelper.generate(),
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
      name: noteToCreate.name as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["name"],
      workspaceId: noteToCreate.workspaceId as Parameters<
        typeof NotesHelper.ensureNotInDb
      >[0]["workspaceId"],
    });
  });
});
