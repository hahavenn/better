import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.DELETE(":spaceId", ":noteId", ":noteValueId"),
  () => {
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

    async function createSpaceWithNoteValue(
      overrides?: Parameters<typeof NotesValuesHelper.createBaseData>[1],
    ) {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const noteValueId = await NotesValuesHelper.createOne(
        spaceId,
        noteId,
        Cookie,
        overrides,
      );

      return {
        noteId,
        noteValueId,
        spaceId,
      };
    }

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await ApiHelper.fetch(
          NOTES_VALUES_ENDPOINTS.DELETE(spaceId, noteId, noteValueId),
          {
            method: "DELETE",
          },
        );

        expect(response.status).toBe(401);
        expect(response.statusText).toBe("Unauthorized");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail when space belongs to another user", async ({
        expect,
      }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const { Cookie: foreignCookie } = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

        const response = await NotesValuesHelper.delete(
          spaceId,
          noteId,
          noteValueId,
          foreignCookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Space not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail when note belongs to another space", async ({
        expect,
      }) => {
        const { noteId, noteValueId } = await createSpaceWithNoteValue();
        const anotherSpaceId = await SpacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.delete(
          anotherSpaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });

      it("should fail when note value belongs to another note", async ({
        expect,
      }) => {
        const { noteValueId, spaceId } = await createSpaceWithNoteValue();
        const anotherNoteId = await NotesHelper.createOne(spaceId, Cookie);
        const noteValueBefore =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.delete(
          spaceId,
          anotherNoteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");

        const noteValueAfter =
          await NotesValuesHelper.getByIdFromDb(noteValueId);

        expect(noteValueAfter).toStrictEqual(noteValueBefore);
      });
    });

    describe("createdAt & updatedAt", () => {
      it("should cascade updatedAt to the parent note and space", async ({
        expect,
      }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();

        const noteBefore = await NotesHelper.getByIdFromDb(noteId);
        const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

        const response = await NotesValuesHelper.delete(
          spaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(204);

        // No request body on delete: the cascade timestamp is the current time.
        // The note and space share one timestamp per operation
        const noteAfter = await NotesHelper.getByIdFromDb(noteId);
        const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
        expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteBefore.updatedAt).getTime(),
        );
        expect(spaceAfter.updatedAt).toBe(noteAfter.updatedAt);
        expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
      });
    });

    describe("other", () => {
      it("should delete note value", async ({ expect }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          spaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(204);

        await NotesValuesHelper.ensureNotInDb({
          id: noteValueId,
        });
      });

      it("should fail with invalid space id", async ({ expect }) => {
        const { noteId, noteValueId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          "invalid_id",
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Space's id must be uuid v4 string");
      });

      it("should fail with invalid note id", async ({ expect }) => {
        const { noteValueId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          spaceId,
          "invalid_id",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail with invalid note value id", async ({ expect }) => {
        const { noteId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          spaceId,
          noteId,
          "invalid_id",
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail when space doesn't exist", async ({ expect }) => {
        const { noteId, noteValueId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Space not found");
      });

      it("should fail when note doesn't exist", async ({ expect }) => {
        const { noteValueId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.delete(
          spaceId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");
      });
    });
  },
);
