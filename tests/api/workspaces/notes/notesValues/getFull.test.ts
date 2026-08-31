import { beforeAll, describe, it } from "vitest";

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";

import { NOTES_VALUES_TYPES } from "~~/shared/constants/notesValues.js";
import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../../helpers/api/index.js";
import NotesHelper from "../../../../helpers/notes/index.js";
import NotesValuesHelper from "../../../../helpers/notesValues/index.js";
import UsersHelper from "../../../../helpers/users/index.js";
import WorkspacesHelper from "../../../../helpers/workspaces/index.js";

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

    const noteValueToCreate_1_1 = {
      canBeComplete: true,
      complete: true,
      value: "Value_1_1",
    };
    const noteValueToCreate_2_1 = {
      value: "Value_2_1",
    };
    const noteValueToCreate_2_2 = {
      value: "Value_2_2",
    };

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
    expect(noteValue_1_1.canBeComplete).toBe(
      noteValueToCreate_1_1.canBeComplete,
    );
    expect(noteValue_1_1.complete).toBe(noteValueToCreate_1_1.complete);
    expect(noteValue_1_1.id)._toBeUUIDv4();
    expect(noteValue_1_1.noteId).toBe(noteId_1);
    expect(noteValue_1_1.type).toBe(NOTES_VALUES_TYPES.TEXT);
    expect(noteValue_1_1.value).toBe(noteValueToCreate_1_1.value);

    const noteValue_2_1 = note_2.values.find(
      (nv) => nv.value === noteValueToCreate_2_1.value,
    );
    const noteValue_2_2 = note_2.values.find(
      (nv) => nv.value === noteValueToCreate_2_2.value,
    );
    if (!(noteValue_2_1 && noteValue_2_2)) {
      throw new Error("Note values not found");
    }

    expect(noteValue_2_1.noteId).toBe(noteId_2);
    expect(noteValue_2_2.noteId).toBe(noteId_2);
  });

  it("should not return note-values of other notes", async ({ expect }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const noteId_1 = await NotesHelper.createOne(workspaceId, Cookie);
    await NotesHelper.createOne(workspaceId, Cookie);

    await NotesValuesHelper.createOne(workspaceId, noteId_1, Cookie);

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
    expect(noteWithValues.values[0]?.noteId).toBe(noteId_1);
  });
});
