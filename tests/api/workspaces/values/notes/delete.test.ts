import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

describe(NOTES_ENDPOINTS.DELETE.name, () => {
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

  async function createWorkspaceWithNote() {
    const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const { data } = await NotesHelper.create(
      workspaceId,
      {
        workspaceId,
      },
      Cookie,
    );

    return data;
  }

  describe("afterId", () => {
    it("should set afterId to null for remaining note when deleting linked one", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const note_1Id = await NotesHelper.createOne(workspaceId, Cookie);
      const note_2Id = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: note_1Id,
      });

      const note_2Before = await NotesHelper.getByIdFromDb(note_2Id);
      expect(note_2Before.afterId).toBe(note_1Id);

      const response = await NotesHelper.delete(workspaceId, note_1Id, Cookie);

      expect(response.status).toBe(204);

      await NotesHelper.ensureNotInDb({
        id: note_1Id,
      });

      const note_2After = await NotesHelper.getByIdFromDb(note_2Id);
      expect(note_2After.afterId).toBeNull();
    });

    it("should re-link afterId of remaining note to deleted one's afterId", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const note_1Id = await NotesHelper.createOne(workspaceId, Cookie);
      const note_2Id = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: note_1Id,
      });
      const note_3Id = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: note_2Id,
      });

      const note_3Before = await NotesHelper.getByIdFromDb(note_3Id);
      expect(note_3Before.afterId).toBe(note_2Id);

      const response = await NotesHelper.delete(workspaceId, note_2Id, Cookie);

      expect(response.status).toBe(204);

      await NotesHelper.ensureNotInDb({
        id: note_2Id,
      });

      const note_3After = await NotesHelper.getByIdFromDb(note_3Id);
      expect(note_3After.afterId).toBe(note_1Id);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DELETE(noteBefore.workspaceId, noteBefore.id),
        {
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const noteBefore = await createWorkspaceWithNote();

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.delete(
        noteBefore.workspaceId,
        noteBefore.id,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when note belongs to another workspace", async ({
      expect,
    }) => {
      const workspaceId_1 = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.delete(
        workspaceId_1,
        noteBefore.id,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should cascade updatedAt to workspace", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(
        noteBefore.workspaceId,
      );

      const response = await NotesHelper.delete(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
      );

      expect(response.status).toBe(204);

      // No request body on delete: the cascade timestamp is the current time
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(
        noteBefore.workspaceId,
      );
      expect(new Date(workspaceAfter.updatedAt).getTime()).toBeGreaterThan(
        new Date(workspaceBefore.updatedAt).getTime(),
      );
    });
  });

  describe("other", () => {
    it("should delete note", async ({ expect }) => {
      const noteBefore = await createWorkspaceWithNote();

      const response = await NotesHelper.delete(
        noteBefore.workspaceId,
        noteBefore.id,
        Cookie,
      );

      expect(response.status).toBe(204);

      await NotesHelper.ensureNotInDb({
        id: noteBefore.id,
      });
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const response = await NotesHelper.delete(
        "invalid_id",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const response = await NotesHelper.delete(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.delete(
        workspaceId,
        "invalid_id",
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.delete(
        workspaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
    });
  });
});
