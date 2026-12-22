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
  NOTE_ITEMS_ENDPOINTS.DUPLICATE(":spaceId", ":noteId", ":noteItemId"),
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

    describe("createdAt & updatedAt", () => {
      it("should create the duplicate with fresh server-generated timestamps", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const original = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(201);
        expect(response.body?.createdAt)._toBeISODate();
        expect(response.body?.updatedAt).toBe(response.body?.createdAt);
        expect(response.body?.createdAt).not.toBe(original.createdAt);
        expect(response.body?.id).not.toBe(original.id);
      });

      it("should cascade updatedAt to the parent note and space", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const noteBefore = await NotesHelper.getByIdFromDb(noteId);
        const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // The note and space share one timestamp per operation — the
        // created duplicate's `updatedAt`
        const noteAfter = await NotesHelper.getByIdFromDb(noteId);
        const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
        expect(noteAfter.updatedAt).toBe(response.body?.updatedAt);
        expect(spaceAfter.updatedAt).toBe(response.body?.updatedAt);
        expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteBefore.updatedAt).getTime(),
        );
        expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
      });
    });

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const itemsBefore = await NoteItemsHelper.getByNoteId(noteId);

        const response = await ApiHelper.fetch(
          NOTE_ITEMS_ENDPOINTS.DUPLICATE(spaceId, noteId, noteItemId),
          {
            method: "POST",
          },
        );

        expect(response.status).toBe(401);
        expect(response.statusMessage).toBe("Unauthorized");

        const itemsAfter = await NoteItemsHelper.getByNoteId(noteId);
        expect(itemsAfter.length).toBe(itemsBefore.length);
      });

      it("should fail when space belongs to another user", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const itemsBefore = await NoteItemsHelper.getByNoteId(noteId);

        const { Cookie: foreignCookie } = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          noteId,
          noteItemId,
          foreignCookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Space not found");

        const itemsAfter = await NoteItemsHelper.getByNoteId(noteId);
        expect(itemsAfter.length).toBe(itemsBefore.length);
      });

      it("should fail when note belongs to another space", async ({
        expect,
      }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();
        const anotherSpaceId = await SpacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const itemsBefore = await NoteItemsHelper.getByNoteId(noteId);

        const response = await NoteItemsHelper.duplicate(
          anotherSpaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Note not found");

        const itemsAfter = await NoteItemsHelper.getByNoteId(noteId);
        expect(itemsAfter.length).toBe(itemsBefore.length);
      });

      it("should fail when note item belongs to another note", async ({
        expect,
      }) => {
        const { noteItemId, spaceId } = await createSpaceWithNoteItem();
        const anotherNoteId = await NotesHelper.createOne(spaceId, Cookie);
        const itemsBefore = await NoteItemsHelper.getByNoteId(anotherNoteId);

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          anotherNoteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("NoteItem not found");

        const itemsAfter = await NoteItemsHelper.getByNoteId(anotherNoteId);
        expect(itemsAfter.length).toBe(itemsBefore.length);
      });
    });

    describe("other", () => {
      it("should duplicate note item as a full copy in the same note", async ({
        expect,
      }) => {
        const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
        const noteId = await NotesHelper.createOne(spaceId, Cookie, {
          canBeComplete: true,
        });
        const noteItemId = await NoteItemsHelper.createOne(
          spaceId,
          noteId,
          Cookie,
          {
            complete: true,
            value: "Value to duplicate",
          },
        );

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // The duplicate fully repeats the original's content in the same
        // note, but gets a fresh identity
        expect(response.body?.complete).toBe(true);
        expect(response.body?.id)._toBeUUIDv4();
        expect(response.body?.id).not.toBe(noteItemId);
        expect(response.body?.noteId).toBe(noteId);
        expect(response.body?.type).toBe("text");
        expect(response.body?.value).toBe("Value to duplicate");

        // The response body matches the stored duplicate
        const duplicateFromDb = await NoteItemsHelper.getByIdFromDb(
          response.body?.id,
        );
        expect({
          ...duplicateFromDb,
          file: null,
        }).toStrictEqual(response.body);

        // The original stays untouched
        const originalFromDb = await NoteItemsHelper.getByIdFromDb(noteItemId);
        expect(originalFromDb.value).toBe("Value to duplicate");
        expect(originalFromDb.complete).toBe(true);
      });

      it("should place the duplicate last in the note's display order", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        await NoteItemsHelper.createOne(spaceId, noteId, Cookie);

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // Items are displayed in ascending `createdAt` order — the
        // duplicate gets the greatest `createdAt`, so it goes last
        const noteItems = await NoteItemsHelper.getByNoteId(noteId);
        expect(noteItems.length).toBe(3);
        const duplicate = noteItems.find(
          (noteItem) => noteItem.id === response.body?.id,
        );
        expect(duplicate).toBeDefined();
        for (const noteItem of noteItems) {
          expect(
            Date.parse(duplicate?.createdAt ?? "") >=
              Date.parse(noteItem.createdAt),
          ).toBe(true);
        }
      });

      it("should fail with invalid space id", async ({ expect }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.duplicate(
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

        const response = await NoteItemsHelper.duplicate(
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

        const response = await NoteItemsHelper.duplicate(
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

        const response = await NoteItemsHelper.duplicate(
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

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteItemId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Note not found");
      });

      it("should fail when note item doesn't exist", async ({ expect }) => {
        const { noteId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.duplicate(
          spaceId,
          noteId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("NoteItem not found");
      });
    });
  },
);
