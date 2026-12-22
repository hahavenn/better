/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectPalette, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.DUPLICATE(":spaceId", ":noteId"), () => {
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

  async function createSpaceWithNote(
    noteData?: Parameters<typeof NotesHelper.createOne>[2],
  ) {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const noteId = await NotesHelper.createOne(spaceId, Cookie, noteData);

    return {
      noteId,
      spaceId,
    };
  }

  describe("palette", () => {
    it.each([
      null,
      "forest",
    ] as const)("preserves %s in the duplicated note", async (palette) => {
      const { noteId, spaceId } = await createSpaceWithNote({
        palette,
      });
      const result = await NotesHelper.duplicate(spaceId, noteId, Cookie);
      expectPalette(result.status).toBe(201);
      expectPalette(result.body?.palette).toBe(palette);
      expectPalette(
        (await NotesHelper.getByIdFromDb(result.body?.id)).palette,
      ).toBe(palette);
      expectPalette((await NotesHelper.getByIdFromDb(noteId)).palette).toBe(
        palette,
      );
    });
  });

  describe("afterId", () => {
    it("should place the duplicate right before the original when the original is the list head", async ({
      expect,
    }) => {
      const { noteId, spaceId } = await createSpaceWithNote();
      const secondNoteId = await NotesHelper.createOne(spaceId, Cookie);

      const response = await NotesHelper.duplicate(spaceId, noteId, Cookie);

      expect(response.status).toBe(201);

      // The copy takes the original's place in the chain (becomes the head),
      // the original is re-linked to follow the copy
      const original = await NotesHelper.getByIdFromDb(noteId);
      const duplicate = await NotesHelper.getByIdFromDb(response.body?.id);
      expect(duplicate.afterId).toBeNull();
      expect(original.afterId).toBe(duplicate.id);

      // The rest of the list keeps its order. The second note was created
      // before the duplicate and is a head too (afterId: null) — heads keep
      // their arrival order, so it stays first
      const notes = await NotesHelper.getBySpaceId(spaceId);
      const sortedIds = SharedNotesHelper.sortByAfterId(notes).map((n) => n.id);
      expect(sortedIds).toEqual([
        secondNoteId,
        duplicate.id,
        noteId,
      ]);
    });

    it("should place the duplicate right before the original in the middle of a chain", async ({
      expect,
    }) => {
      const { noteId: note_1Id, spaceId } = await createSpaceWithNote();
      const note_2Id = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: note_1Id,
      });
      const note_3Id = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: note_2Id,
      });

      const response = await NotesHelper.duplicate(spaceId, note_2Id, Cookie);

      expect(response.status).toBe(201);

      // The copy is inserted between note_1 and the original, the rest of
      // the chain keeps its links
      const duplicate = await NotesHelper.getByIdFromDb(response.body?.id);
      const note_1 = await NotesHelper.getByIdFromDb(note_1Id);
      const note_2 = await NotesHelper.getByIdFromDb(note_2Id);
      const note_3 = await NotesHelper.getByIdFromDb(note_3Id);
      expect(duplicate.afterId).toBe(note_1Id);
      expect(note_2.afterId).toBe(duplicate.id);
      expect(note_1.afterId).toBeNull();
      expect(note_3.afterId).toBe(note_2Id);

      const notes = await NotesHelper.getBySpaceId(spaceId);
      const sortedIds = SharedNotesHelper.sortByAfterId(notes).map((n) => n.id);
      expect(sortedIds).toEqual([
        note_1Id,
        duplicate.id,
        note_2Id,
        note_3Id,
      ]);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create the duplicate and its values with fresh server-generated timestamps", async ({
      expect,
    }) => {
      const { noteId, spaceId } = await createSpaceWithNote();
      const noteItemId = await NoteItemsHelper.createOne(
        spaceId,
        noteId,
        Cookie,
      );
      const original = await NotesHelper.getByIdFromDb(noteId);
      const originalItem = await NoteItemsHelper.getByIdFromDb(noteItemId);

      const response = await NotesHelper.duplicate(spaceId, noteId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.createdAt)._toBeISODate();
      expect(response.body?.updatedAt).toBe(response.body?.createdAt);
      expect(response.body?.createdAt).not.toBe(original.createdAt);

      const duplicateItem = response.body?.items[0];
      expect(duplicateItem?.createdAt)._toBeISODate();
      expect(duplicateItem?.updatedAt).toBe(duplicateItem?.createdAt);
      expect(duplicateItem?.createdAt).not.toBe(originalItem.createdAt);
    });

    it("should cascade updatedAt to the parent space", async ({ expect }) => {
      const { noteId, spaceId } = await createSpaceWithNote();
      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await NotesHelper.duplicate(spaceId, noteId, Cookie);

      expect(response.status).toBe(201);

      // The space shares one timestamp per operation — the created
      // duplicate's `updatedAt`
      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
      expect(spaceAfter.updatedAt).toBe(response.body?.updatedAt);
      expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const { noteId, spaceId } = await createSpaceWithNote();
      const notesBefore = await NotesHelper.getBySpaceId(spaceId);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DUPLICATE(spaceId, noteId),
        {
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");

      const notesAfter = await NotesHelper.getBySpaceId(spaceId);
      expect(notesAfter.length).toBe(notesBefore.length);
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const { noteId, spaceId } = await createSpaceWithNote();
      const notesBefore = await NotesHelper.getBySpaceId(spaceId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.duplicate(
        spaceId,
        noteId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      const notesAfter = await NotesHelper.getBySpaceId(spaceId);
      expect(notesAfter.length).toBe(notesBefore.length);
    });

    it("should fail when note belongs to another space", async ({ expect }) => {
      const { noteId } = await createSpaceWithNote();
      const anotherSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const notesBefore = await NotesHelper.getBySpaceId(anotherSpaceId);

      const response = await NotesHelper.duplicate(
        anotherSpaceId,
        noteId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");

      const notesAfter = await NotesHelper.getBySpaceId(anotherSpaceId);
      expect(notesAfter.length).toBe(notesBefore.length);
    });
  });

  describe("other", () => {
    it("should duplicate note as a full copy in the same space", async ({
      expect,
    }) => {
      const { noteId, spaceId } = await createSpaceWithNote({
        canBeComplete: true,
        name: "Note to duplicate",
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        complete: true,
        value: "Value 1",
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        complete: false,
        value: "Value 2",
      });

      const response = await NotesHelper.duplicate(spaceId, noteId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The copy fully repeats the original's content with fresh identity
      expect(response.body.afterId).toBeNull();
      expect(response.body.canBeComplete).toBe(true);
      expect(response.body.name).toBe("Note to duplicate");
      expect(response.body.spaceId).toBe(spaceId);
      expect(response.body.items.length).toBe(2);

      const duplicateItem_1 = response.body.items[0];
      const duplicateItem_2 = response.body.items[1];
      expect(duplicateItem_1?.complete).toBe(true);
      expect(duplicateItem_1?.value).toBe("Value 1");
      expect(duplicateItem_1?.noteId).toBe(response.body.id);
      expect(duplicateItem_2?.complete).toBe(false);
      expect(duplicateItem_2?.value).toBe("Value 2");
      expect(duplicateItem_2?.noteId).toBe(response.body.id);

      // The response body matches the stored duplicate
      const duplicateFromDb = await NotesHelper.getByIdFromDb(response.body.id);
      expect(duplicateFromDb.id).toBe(response.body.id);
      expect(duplicateFromDb.name).toBe(response.body.name);
      expect(duplicateFromDb.canBeComplete).toBe(response.body.canBeComplete);
      expect(duplicateFromDb.spaceId).toBe(response.body.spaceId);

      const duplicateItemsFromDb = await NoteItemsHelper.getByNoteId(
        response.body.id,
      );
      expect(duplicateItemsFromDb.length).toBe(2);
      expect(duplicateItemsFromDb[0]?.value).toBe("Value 1");
      expect(duplicateItemsFromDb[0]?.complete).toBe(true);
      expect(duplicateItemsFromDb[1]?.value).toBe("Value 2");
      expect(duplicateItemsFromDb[1]?.complete).toBe(false);

      // The original keeps its content and values
      const originalFromDb = await NotesHelper.getByIdFromDb(noteId);
      expect(originalFromDb.name).toBe("Note to duplicate");
      expect(originalFromDb.canBeComplete).toBe(true);
      const originalItemsFromDb = await NoteItemsHelper.getByNoteId(noteId);
      expect(originalItemsFromDb.length).toBe(2);
      expect(originalItemsFromDb[0]?.value).toBe("Value 1");
      expect(originalItemsFromDb[1]?.value).toBe("Value 2");
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const { noteId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        "invalid_id",
        noteId,
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const { spaceId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        spaceId,
        "invalid_id",
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const { noteId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        noteId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const { spaceId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        spaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
    });
  });
});
