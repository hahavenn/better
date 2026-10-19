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

  describe("createdAt & updatedAt", () => {
    it("should return note-values ordered by createdAt (new ones last)", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      // Deterministic ascending client-provided timestamps (server-generated
      // ones are covered by prepareToCreate unit tests)
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        createdAt: "2026-04-26T15:49:30.472Z",
        value: "Value_1",
      });
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        createdAt: "2026-04-26T15:49:30.500Z",
        value: "Value_2",
      });
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        createdAt: "2026-04-26T15:49:30.900Z",
        value: "Value_3",
      });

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

      const note = body.values.find((n) => n.id === noteId);
      if (!note) {
        throw new Error("Note not found in workspace values");
      }

      // Values come in creation order: new ones go last
      expect(note.values.map((nv) => nv.value)).toEqual([
        "Value_1",
        "Value_2",
        "Value_3",
      ]);
    });

    it("should place a value with server-generated createdAt after values with older client-provided ones", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      // An old client-provided timestamp goes first, the server-generated one
      // (current time) goes last
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        createdAt: "2020-01-01T00:00:00.000Z",
        value: "Value_old",
      });
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        value: "Value_new",
      });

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

      const note = body.values.find((n) => n.id === noteId);
      if (!note) {
        throw new Error("Note not found in workspace values");
      }

      expect(note.values.map((nv) => nv.value)).toEqual([
        "Value_old",
        "Value_new",
      ]);
    });
  });

  describe("other", () => {
    it("should return full workspace with notes containing note-values", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const noteId_1 = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
        name: "Note_1",
      });
      const noteId_2 = await NotesHelper.createOne(workspaceId, Cookie, {
        name: "Note_2",
      });

      const noteValueToCreate_1_1 = NotesValuesHelper.createBaseData(noteId_1, {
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
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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
});
