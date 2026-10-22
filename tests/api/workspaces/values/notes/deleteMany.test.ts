import { beforeAll, describe, expect as expectResult, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

describe(NOTES_ENDPOINTS.DELETE_MANY.name, () => {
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

  describe("afterId", () => {
    it("links a survivor to the nearest predecessor outside the deleted chain", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstId = await NotesHelper.createOne(workspaceId, Cookie);
      const secondId = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: firstId,
      });
      const thirdId = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: secondId,
      });
      const fourthId = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: thirdId,
      });

      const response = await NotesHelper.deleteMany(
        workspaceId,
        [
          secondId,
          thirdId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      await NotesHelper.ensureNotInDb({
        id: secondId,
      });
      await NotesHelper.ensureNotInDb({
        id: thirdId,
      });
      expect((await NotesHelper.getByIdFromDb(fourthId)).afterId).toBe(firstId);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("touches the workspace once when selected notes are deleted", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);
      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await NotesHelper.deleteMany(
        workspaceId,
        [
          noteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);
      expect(new Date(workspaceAfter.updatedAt).getTime()).toBeGreaterThan(
        new Date(workspaceBefore.updatedAt).getTime(),
      );
    });
  });

  describe("auth", () => {
    it("fails without auth", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DELETE_MANY(workspaceId),
        {
          body: JSON.stringify([
            noteId,
          ]),
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");
      expect((await NotesHelper.getByIdFromDb(noteId)).id).toBe(noteId);
    });

    it("hides a workspace owned by another user", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);
      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.deleteMany(
        workspaceId,
        [
          noteId,
        ],
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
      expect((await NotesHelper.getByIdFromDb(noteId)).id).toBe(noteId);
    });

    it("rolls back when one selected note belongs to another workspace", async ({
      expect,
    }) => {
      const firstWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const secondWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstNoteId = await NotesHelper.createOne(firstWorkspaceId, Cookie);
      const foreignNoteId = await NotesHelper.createOne(
        secondWorkspaceId,
        Cookie,
      );

      const response = await NotesHelper.deleteMany(
        firstWorkspaceId,
        [
          firstNoteId,
          foreignNoteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
      expect((await NotesHelper.getByIdFromDb(firstNoteId)).id).toBe(
        firstNoteId,
      );
      expect((await NotesHelper.getByIdFromDb(foreignNoteId)).id).toBe(
        foreignNoteId,
      );
    });
  });

  describe("other", () => {
    it("deletes selected notes and preserves unselected notes", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const selectedId = await NotesHelper.createOne(workspaceId, Cookie);
      const preservedId = await NotesHelper.createOne(workspaceId, Cookie);

      const response = await NotesHelper.deleteMany(
        workspaceId,
        [
          selectedId,
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      await NotesHelper.ensureNotInDb({
        id: selectedId,
      });
      expect((await NotesHelper.getByIdFromDb(preservedId)).id).toBe(
        preservedId,
      );
    });

    it("deletes every note only with the explicit delete-all query", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstId = await NotesHelper.createOne(workspaceId, Cookie);
      const secondId = await NotesHelper.createOne(workspaceId, Cookie);

      const response = await NotesHelper.deleteMany(workspaceId, null, Cookie);

      expect(response.status).toBe(204);
      await NotesHelper.ensureNotInDb({
        id: firstId,
      });
      await NotesHelper.ensureNotInDb({
        id: secondId,
      });
    });

    it("accepts explicit delete-all for an empty workspace", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.deleteMany(workspaceId, null, Cookie);

      expect(response.status).toBe(204);
    });

    it.each([
      [
        "missing body and query",
        NOTES_ENDPOINTS.DELETE_MANY,
        undefined,
      ],
      [
        "empty array",
        NOTES_ENDPOINTS.DELETE_MANY,
        [],
      ],
      [
        "duplicate ids",
        NOTES_ENDPOINTS.DELETE_MANY,
        [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
      ],
      [
        "object body",
        NOTES_ENDPOINTS.DELETE_MANY,
        {
          ids: [
            "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          ],
        },
      ],
      [
        "body combined with delete-all",
        NOTES_ENDPOINTS.DELETE_ALL,
        [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
      ],
    ])("rejects %s", async (_name, endpoint, body) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await ApiHelper.fetch(endpoint(workspaceId), {
        ...(body === undefined
          ? {}
          : {
              body: JSON.stringify(body),
            }),
        headers: {
          Cookie,
        },
        method: "DELETE",
      });

      expectResult(response.status).toBe(400);
    });

    it.each([
      "false",
      "1",
      "true&deleteAll=true",
      "true&unexpected=value",
    ])("rejects deleteAll=%s", async (query) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await ApiHelper.fetch(
        `${NOTES_ENDPOINTS.DELETE_MANY(workspaceId)}?deleteAll=${query}`,
        {
          headers: {
            Cookie,
          },
          method: "DELETE",
        },
      );

      expectResult(response.status).toBe(400);
    });

    it("fails with invalid workspace id", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DELETE_ALL("invalid-id"),
        {
          headers: {
            Cookie,
          },
          method: "DELETE",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });
  });
});
