import { beforeAll, describe, it } from "vitest";

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

describe(`${WORKSPACES_ENDPOINTS.GET_FULL.name} (notes)`, () => {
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

  describe("other", () => {
    it("should return full workspace with notes", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const noteToCreate_1 = NotesHelper.createBaseData(null, {
        name: ApiHelper.generate(),
      });
      const noteToCreate_2 = NotesHelper.createBaseData(null, {
        name: ApiHelper.generate(),
      });

      const noteId_1 = await NotesHelper.createOne(workspaceId, Cookie, {
        name: noteToCreate_1.name,
      });
      const noteId_2 = await NotesHelper.createOne(workspaceId, Cookie, {
        name: noteToCreate_2.name,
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
      expect(body.values).toHaveLength(2);

      const note_1 = body.values.find((note) => note.id === noteId_1);
      const note_2 = body.values.find((note) => note.id === noteId_2);
      if (!(note_1 && note_2)) {
        throw new Error("Notes not found in workspace values");
      }

      expect(note_1.afterId).toBeNull();
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_1,
          workspaceId,
        },
        note_1,
      );
      expect(note_1.values).toHaveLength(0);

      expect(note_2.afterId).toBeNull();
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_2,
          workspaceId,
        },
        note_2,
      );
      expect(note_2.values).toHaveLength(0);
    });

    it("should not return notes of other workspaces", async ({ expect }) => {
      const workspaceId_1 = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const workspaceId_2 = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      await NotesHelper.createOne(workspaceId_1, Cookie);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.GET_FULL(workspaceId_2),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: WorkspacesGetFullResponse = await response.json();
      expect(response.status).toBe(200);
      expect(body.values).toHaveLength(0);
    });
  });
});
