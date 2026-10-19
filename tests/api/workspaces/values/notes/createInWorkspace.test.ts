import { beforeAll, describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";
import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/workspaces/values/notes/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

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
    it("shouldn't create workspace with note with not null id", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(null),
            id: ApiHelper.generate(),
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
        "Id of note to create must be null",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("name", () => {
    it("should create workspace with note with null name", async ({
      expect,
    }) => {
      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        name: null,
        workspaceId: null,
      };

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate,
        ],
      });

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

      const body: WorkspacesCreateResponse = await createResponse.json();
      expect(createResponse.status).toBe(201);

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

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: workspaceName,
        values: [
          noteToCreate,
        ],
      });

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
        ...WorkspacesHelper.notes.createBaseData(user.id, {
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
      expect(createResponse.statusText).toBe("Note name must be string");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("workspaceId", () => {
    it("shouldn't create workspace with note with not null workspaceId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          NotesHelper.createBaseData("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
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
        "Note's workspaceId must be null when creating note inside workspace",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("other", () => {
    it("should create workspace with single note", async ({ expect }) => {
      const noteToCreate = {
        ...NotesHelper.createBaseData(null),
        workspaceId: null,
      };

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate,
        ],
      });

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

      const body: WorkspacesCreateResponse = await createResponse.json();
      expect(createResponse.status).toBe(201);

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

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate_1,
          noteToCreate_2,
        ],
      });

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

      const body: WorkspacesCreateResponse = await createResponse.json();
      expect(createResponse.status).toBe(201);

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
    });

    it("shouldn't create workspace with note with unexpected property", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(null),
            unexpectedProperty: "unexpected",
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
