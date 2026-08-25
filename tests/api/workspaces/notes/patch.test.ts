import { beforeAll, describe, it } from "vitest";

import type {
  NoteBase,
  NoteDataToCreate,
  NoteDataToUpdate,
} from "~~/shared/types/notes.js";

import {
  MAX_NOTE_NAME_LENGTH,
  NOTES_ENDPOINTS,
} from "~~/shared/constants/notes.js";

import ApiHelper from "../../../helpers/api/index.js";
import NotesHelper from "../../../helpers/notes/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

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

  async function createWorkspace() {
    const { data } = await WorkspacesHelper.create(
      [
        WorkspacesHelper.createBaseData(userId),
      ],
      Cookie,
    );

    const workspaceId = data.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

    return workspaceId;
  }

  function createNote(
    workspaceId: string,
    overrides?: Partial<Omit<NoteDataToCreate, "workspaceId">>,
  ) {
    return NotesHelper.create(
      workspaceId,
      {
        ...overrides,
        workspaceId,
      },
      Cookie,
    );
  }

  async function createWorkspaceWithNote(
    overrides?: Partial<Omit<NoteDataToCreate, "workspaceId">>,
  ) {
    const workspaceId = await createWorkspace();
    const { data } = await createNote(workspaceId, overrides);

    return {
      data,
      workspaceId,
    };
  }

  function patchNote(workspaceId: string, noteId: string, data: unknown) {
    return ApiHelper.fetch(NOTES_ENDPOINTS.PATCH(workspaceId, noteId), {
      body: JSON.stringify(data),
      headers: {
        Cookie,
      },
      method: "PATCH",
    });
  }

  it("should update note name", async ({ expect }) => {
    const nameAfter: NoteBase["name"] = ApiHelper.generate();

    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      name: nameAfter,
    });

    expect(response.status).toBe(204);

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(nameAfter);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should update note name to null", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      name: null,
    });

    expect(response.status).toBe(204);

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBeNull();
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should update note afterId", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();
    const { data: otherNote } = await createNote(workspaceId);

    const response = await patchNote(workspaceId, noteBefore.id, {
      afterId: otherNote.id,
    });

    expect(response.status).toBe(204);

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(otherNote.id);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should update note afterId to null", async ({ expect }) => {
    const { workspaceId, data: otherNote } = await createWorkspaceWithNote();
    const { data: noteBefore } = await createNote(workspaceId, {
      afterId: otherNote.id,
    });

    const response = await patchNote(workspaceId, noteBefore.id, {
      afterId: null,
    });

    expect(response.status).toBe(204);

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBeNull();
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should update note with all allowed properties", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();
    const { data: otherNote } = await createNote(workspaceId);

    const toUpdate: NoteDataToUpdate = {
      afterId: otherNote.id,
      name: ApiHelper.generate(),
    };

    const response = await patchNote(workspaceId, noteBefore.id, toUpdate);

    expect(response.status).toBe(204);

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(toUpdate.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(toUpdate.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail without body", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.PATCH(workspaceId, noteBefore.id),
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

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with non-string name", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      name: 1,
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Note name must be string");

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with name longer than max", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      name: "n".repeat(MAX_NOTE_NAME_LENGTH + 1),
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    );

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with invalid afterId", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      afterId: "1",
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail when afterId equals noteId", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      afterId: noteBefore.id,
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      "Note's after id can't be same as noteId itself",
    );

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with empty body", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {});

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("No data to update");

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with unexpected property", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      unknownProperty: "unknown",
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Unrecognized key: "unknownProperty"');

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with forbidden id property", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Unrecognized key: "id"');

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with forbidden workspaceId property", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      workspaceId,
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Unrecognized key: "workspaceId"');

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with forbidden values property", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId, noteBefore.id, {
      values: [],
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Unrecognized key: "values"');

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail without auth", async ({ expect }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.PATCH(workspaceId, noteBefore.id),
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

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with invalid workspace id", async ({ expect }) => {
    const response = await patchNote(
      "invalid_id",
      "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      {
        name: ApiHelper.generate(),
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
  });

  it("should fail when workspace doesn't exist", async ({ expect }) => {
    const response = await patchNote(
      "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      {
        name: ApiHelper.generate(),
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");
  });

  it("should fail when workspace belongs to another user", async ({
    expect,
  }) => {
    const { workspaceId, data: noteBefore } = await createWorkspaceWithNote();

    const { Cookie: foreignCookie } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.PATCH(workspaceId, noteBefore.id),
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

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });

  it("should fail with invalid note id", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const response = await patchNote(workspaceId, "invalid_id", {
      name: ApiHelper.generate(),
    });

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
  });

  it("should fail when note doesn't exist", async ({ expect }) => {
    const workspaceId = await createWorkspace();

    const response = await patchNote(
      workspaceId,
      "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      {
        name: ApiHelper.generate(),
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Note not found");
  });

  it("should fail when note belongs to another workspace", async ({
    expect,
  }) => {
    const workspaceId_1 = await createWorkspace();
    const { data: noteBefore } = await createWorkspaceWithNote();

    const response = await patchNote(workspaceId_1, noteBefore.id, {
      name: ApiHelper.generate(),
    });

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Note not found");

    const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

    expect(noteAfter.afterId).toBe(noteBefore.afterId);
    expect(noteAfter.id).toBe(noteBefore.id);
    expect(noteAfter.name).toBe(noteBefore.name);
    expect(noteAfter.workspaceId).toBe(noteBefore.workspaceId);
  });
});
