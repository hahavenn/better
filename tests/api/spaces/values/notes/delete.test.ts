/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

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

  async function createSpaceWithNote() {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const { data } = await NotesHelper.create(
      spaceId,
      {
        spaceId,
      },
      Cookie,
    );

    return data;
  }

  describe("afterId", () => {
    it("should set afterId to null for remaining note when deleting linked one", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const note_1Id = await NotesHelper.createOne(spaceId, Cookie);
      const note_2Id = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: note_1Id,
      });

      const note_2Before = await NotesHelper.getByIdFromDb(note_2Id);
      expect(note_2Before.afterId).toBe(note_1Id);

      const response = await NotesHelper.delete(spaceId, note_1Id, Cookie);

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
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const note_1Id = await NotesHelper.createOne(spaceId, Cookie);
      const note_2Id = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: note_1Id,
      });
      const note_3Id = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: note_2Id,
      });

      const note_3Before = await NotesHelper.getByIdFromDb(note_3Id);
      expect(note_3Before.afterId).toBe(note_2Id);

      const response = await NotesHelper.delete(spaceId, note_2Id, Cookie);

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
      const noteBefore = await createSpaceWithNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DELETE(noteBefore.spaceId, noteBefore.id),
        {
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.delete(
        noteBefore.spaceId,
        noteBefore.id,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when note belongs to another space", async ({ expect }) => {
      const spaceId_1 = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.delete(
        spaceId_1,
        noteBefore.id,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should cascade updatedAt to space", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const spaceBefore = await SpacesHelper.getByIdFromDb(noteBefore.spaceId);

      const response = await NotesHelper.delete(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
      );

      expect(response.status).toBe(204);

      // No request body on delete: the cascade timestamp is the current time
      const spaceAfter = await SpacesHelper.getByIdFromDb(noteBefore.spaceId);
      expect(new Date(spaceAfter.updatedAt).getTime()).toBeGreaterThan(
        new Date(spaceBefore.updatedAt).getTime(),
      );
    });
  });

  describe("other", () => {
    it("should delete note", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.delete(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
      );

      expect(response.status).toBe(204);

      await NotesHelper.ensureNotInDb({
        id: noteBefore.id,
      });
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const response = await NotesHelper.delete(
        "invalid_id",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const response = await NotesHelper.delete(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.delete(spaceId, "invalid_id", Cookie);

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.delete(
        spaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
    });
  });
});
