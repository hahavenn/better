import { beforeAll, describe, it } from "vitest";

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(`${WORKSPACES_ENDPOINTS.GET_FULL.name} (notes values)`, () => {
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

  it("should return full workspace with notes containing note-values", async ({
    expect,
  }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const noteId_1 = await NotesHelper.createOne(workspaceId, Cookie, {
      name: "Note_1",
    });
    const noteId_2 = await NotesHelper.createOne(workspaceId, Cookie, {
      name: "Note_2",
    });

    const noteValueToCreate_1_1 = NotesValuesHelper.createBaseData(noteId_1, {
      canBeComplete: true,
      complete: true,
      value: "Value_1_1",
    });
    const noteValueToCreate_2_1 = NotesValuesHelper.createBaseData(noteId_2, {
      value: "Value_2_1",
    });
    const noteValueToCreate_2_2 = NotesValuesHelper.createBaseData(noteId_2, {
      value: "Value_2_2",
    });

    await NotesValuesHelper.createOne(
      workspaceId,
      noteId_1,
      Cookie,
      noteValueToCreate_1_1,
    );
    await NotesValuesHelper.createOne(
      workspaceId,
      noteId_2,
      Cookie,
      noteValueToCreate_2_1,
    );
    await NotesValuesHelper.createOne(
      workspaceId,
      noteId_2,
      Cookie,
      noteValueToCreate_2_2,
    );

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    const body: WorkspacesGetFullResponse = await response.json();
    expect(response.status).toBe(200);
    expect(body.values).toHaveLength(2);

    const note_1 = body.values.find((note) => note.id === noteId_1);
    const note_2 = body.values.find((note) => note.id === noteId_2);
    if (!(note_1 && note_2)) {
      throw new Error("Notes not found in workspace values");
    }

    expect(note_1.values).toHaveLength(1);
    expect(note_2.values).toHaveLength(2);

    const noteValue_1_1 = note_1.values[0];
    if (!noteValue_1_1) {
      throw new Error("Note value not found");
    }
    NotesValuesHelper.expectToMatch(noteValueToCreate_1_1, noteValue_1_1);

    const noteValue_2_1 = note_2.values.find(
      (nv) => nv.value === noteValueToCreate_2_1.value,
    );
    const noteValue_2_2 = note_2.values.find(
      (nv) => nv.value === noteValueToCreate_2_2.value,
    );
    if (!(noteValue_2_1 && noteValue_2_2)) {
      throw new Error("Note values not found");
    }

    NotesValuesHelper.expectToMatch(noteValueToCreate_2_1, noteValue_2_1);
    NotesValuesHelper.expectToMatch(noteValueToCreate_2_2, noteValue_2_2);
  });

  it("should not return note-values of other notes", async ({ expect }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const noteId_1 = await NotesHelper.createOne(workspaceId, Cookie);
    await NotesHelper.createOne(workspaceId, Cookie);

    const noteValueToCreate = NotesValuesHelper.createBaseData(noteId_1);
    await NotesValuesHelper.createOne(
      workspaceId,
      noteId_1,
      Cookie,
      noteValueToCreate,
    );

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    const body: WorkspacesGetFullResponse = await response.json();
    expect(response.status).toBe(200);
    expect(body.values).toHaveLength(2);

    const notesWithValues = body.values.filter(
      (note) => note.values.length > 0,
    );
    expect(notesWithValues).toHaveLength(1);

    const noteWithValues = notesWithValues[0];
    if (!noteWithValues) {
      throw new Error("Note with values not found");
    }
    expect(noteWithValues.id).toBe(noteId_1);

    const noteValue = noteWithValues.values[0];
    if (!noteValue) {
      throw new Error("Note value not found");
    }
    NotesValuesHelper.expectToMatch(noteValueToCreate, noteValue);
  });
});
