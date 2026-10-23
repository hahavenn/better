import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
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
      const noteValueId = await NotesValuesHelper.createOne(
        spaceId,
        noteId,
        Cookie,
      );
      const original = await NotesHelper.getByIdFromDb(noteId);
      const originalValue = await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await NotesHelper.duplicate(spaceId, noteId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.createdAt)._toBeISODate();
      expect(response.body?.updatedAt).toBe(response.body?.createdAt);
      expect(response.body?.createdAt).not.toBe(original.createdAt);

      const duplicateValue = response.body?.values[0];
      expect(duplicateValue?.createdAt)._toBeISODate();
      expect(duplicateValue?.updatedAt).toBe(duplicateValue?.createdAt);
      expect(duplicateValue?.createdAt).not.toBe(originalValue.createdAt);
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
      expect(response.statusText).toBe("Unauthorized");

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
      expect(response.statusText).toBe("Space not found");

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
      expect(response.statusText).toBe("Note not found");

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
      await NotesValuesHelper.createOne(spaceId, noteId, Cookie, {
        complete: true,
        value: "Value 1",
      });
      await NotesValuesHelper.createOne(spaceId, noteId, Cookie, {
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
      expect(response.body.values.length).toBe(2);

      const duplicateValue_1 = response.body.values[0];
      const duplicateValue_2 = response.body.values[1];
      expect(duplicateValue_1?.complete).toBe(true);
      expect(duplicateValue_1?.value).toBe("Value 1");
      expect(duplicateValue_1?.noteId).toBe(response.body.id);
      expect(duplicateValue_2?.complete).toBe(false);
      expect(duplicateValue_2?.value).toBe("Value 2");
      expect(duplicateValue_2?.noteId).toBe(response.body.id);

      // The response body matches the stored duplicate
      const duplicateFromDb = await NotesHelper.getByIdFromDb(response.body.id);
      expect(duplicateFromDb.id).toBe(response.body.id);
      expect(duplicateFromDb.name).toBe(response.body.name);
      expect(duplicateFromDb.canBeComplete).toBe(response.body.canBeComplete);
      expect(duplicateFromDb.spaceId).toBe(response.body.spaceId);

      const duplicateValuesFromDb = await NotesValuesHelper.getByNoteId(
        response.body.id,
      );
      expect(duplicateValuesFromDb.length).toBe(2);
      expect(duplicateValuesFromDb[0]?.value).toBe("Value 1");
      expect(duplicateValuesFromDb[0]?.complete).toBe(true);
      expect(duplicateValuesFromDb[1]?.value).toBe("Value 2");
      expect(duplicateValuesFromDb[1]?.complete).toBe(false);

      // The original keeps its content and values
      const originalFromDb = await NotesHelper.getByIdFromDb(noteId);
      expect(originalFromDb.name).toBe("Note to duplicate");
      expect(originalFromDb.canBeComplete).toBe(true);
      const originalValuesFromDb = await NotesValuesHelper.getByNoteId(noteId);
      expect(originalValuesFromDb.length).toBe(2);
      expect(originalValuesFromDb[0]?.value).toBe("Value 1");
      expect(originalValuesFromDb[1]?.value).toBe("Value 2");
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const { noteId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        "invalid_id",
        noteId,
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Space's id must be uuid v4 string");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const { spaceId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        spaceId,
        "invalid_id",
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const { noteId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        noteId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Space not found");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const { spaceId } = await createSpaceWithNote();

      const response = await NotesHelper.duplicate(
        spaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
    });
  });
});
