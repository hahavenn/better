/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(
  NOTE_ITEMS_ENDPOINTS.DELETE(":spaceId", ":noteId", ":noteItemId"),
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

    async function createSpaceWithNoteItem(
      overrides?: Parameters<typeof NoteItemsHelper.createBaseData>[1],
    ) {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const noteItemId = await NoteItemsHelper.createOne(
        spaceId,
        noteId,
        Cookie,
        overrides,
      );

      return {
        noteId,
        noteItemId,
        spaceId,
      };
    }

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await ApiHelper.fetch(
          NOTE_ITEMS_ENDPOINTS.DELETE(spaceId, noteId, noteItemId),
          {
            method: "DELETE",
          },
        );

        expect(response.status).toBe(401);
        expect(response.statusMessage).toBe("Unauthorized");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail when space belongs to another user", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const { Cookie: foreignCookie } = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

        const response = await NoteItemsHelper.delete(
          spaceId,
          noteId,
          noteItemId,
          foreignCookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Space not found");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail when note belongs to another space", async ({
        expect,
      }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();
        const anotherSpaceId = await SpacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.delete(
          anotherSpaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Note not found");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail when note item belongs to another note", async ({
        expect,
      }) => {
        const { noteItemId, spaceId } = await createSpaceWithNoteItem();
        const anotherNoteId = await NotesHelper.createOne(spaceId, Cookie);
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.delete(
          spaceId,
          anotherNoteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("NoteItem not found");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("createdAt & updatedAt", () => {
      it("should cascade updatedAt to the parent note and space", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const noteBefore = await NotesHelper.getByIdFromDb(noteId);
        const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

        const response = await NoteItemsHelper.delete(
          spaceId,
          noteId,
          noteItemId,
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
      it("should delete note item", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.delete(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(204);

        await NoteItemsHelper.ensureNotInDb({
          id: noteItemId,
        });
      });

      it("should fail with invalid space id", async ({ expect }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.delete(
          "invalid_id",
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Space's id must be uuid v4 string",
        );
      });

      it("should fail with invalid note id", async ({ expect }) => {
        const { noteItemId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.delete(
          spaceId,
          "invalid_id",
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note's 'id' must be uuid v4 string",
        );
      });

      it("should fail with invalid note item id", async ({ expect }) => {
        const { noteId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.delete(
          spaceId,
          noteId,
          "invalid_id",
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note's 'id' must be uuid v4 string",
        );
      });

      it("should fail when space doesn't exist", async ({ expect }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.delete(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Space not found");
      });

      it("should fail when note doesn't exist", async ({ expect }) => {
        const { noteItemId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.delete(
          spaceId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Note not found");
      });
    });
  },
);
