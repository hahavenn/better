/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.DUPLICATE(":spaceId")} (notes)`, () => {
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

  async function createSpaceWithNotes(spaceData?: Partial<SpaceDataToCreate>) {
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(userId, spaceData),
      ],
      Cookie,
    );

    const spaceId = data.success[0]?.id;
    if (!spaceId) {
      throw new Error("Space not created");
    }

    // Two notes with two values each, chained via afterId in creation order
    const noteIds: string[] = [];
    for (let i = 1; i <= 2; i++) {
      // biome-ignore lint/performance/noAwaitInLoops: notes must be created strictly sequentially to keep their afterId chain in creation order
      const noteId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
        palette: i === 1 ? "forest" : null,
        name: `Note ${i}`,
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        complete: true,
        value: "Value 1",
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        complete: false,
        value: "Value 2",
      });

      noteIds.push(noteId);
    }

    return {
      noteIds,
      spaceId,
    };
  }

  describe("type", () => {
    it("should copy the notes type to the duplicate", async ({ expect }) => {
      const { spaceId } = await createSpaceWithNotes();

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.type).toBe("notes");
    });
  });

  describe("settings", () => {
    it("should copy the notes settings to the duplicate", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithNotes({
        settings: SpacesNotesSettingsHelper.createBaseData({
          progressBar: true,
        }),
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      const duplicateSettings =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(response.body.id);
      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          progressBar: true,
        }),
        duplicateSettings,
      );
    });
  });

  describe("values", () => {
    it("should copy all notes in the same display order", async ({
      expect,
    }) => {
      const { noteIds, spaceId } = await createSpaceWithNotes();

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The copy gets fresh ids and a relinked afterId chain in the same
      // display order: one head, each next note follows the previous one
      const duplicateNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getBySpaceId(response.body.id),
      );
      expect(duplicateNotes.length).toBe(2);
      expect(duplicateNotes.map((note) => note.palette)).toEqual([
        "forest",
        null,
      ]);
      expect(duplicateNotes.map((n) => n.name)).toEqual([
        "Note 1",
        "Note 2",
      ]);

      const duplicateNote_1 = duplicateNotes[0];
      const duplicateNote_2 = duplicateNotes[1];
      if (!(duplicateNote_1 && duplicateNote_2)) {
        throw new Error("Duplicate notes not created");
      }
      expect(duplicateNote_1.afterId).toBeNull();
      expect(duplicateNote_2.afterId).toBe(duplicateNote_1.id);

      // The copy's notes ids differ from the original's ones
      expect(duplicateNote_1.id).not.toBe(noteIds[0]);
      expect(duplicateNote_2.id).not.toBe(noteIds[1]);

      // The original keeps its notes untouched
      const originalNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getBySpaceId(spaceId),
      );
      expect(originalNotes.map((n) => n.name)).toEqual([
        "Note 1",
        "Note 2",
      ]);
      expect(originalNotes[0]?.id).toBe(noteIds[0]);
      expect(originalNotes[1]?.id).toBe(noteIds[1]);
    });

    it("should copy the notes' items with their complete states", async ({
      expect,
    }) => {
      const { noteIds, spaceId } = await createSpaceWithNotes();

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The copy's notes repeat the original's values (content, order and
      // `complete` states), but are linked to the copy's notes
      const duplicateNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getBySpaceId(response.body.id),
      );
      const duplicateNote_1 = duplicateNotes[0];
      const duplicateNote_2 = duplicateNotes[1];
      if (!(duplicateNote_1 && duplicateNote_2)) {
        throw new Error("Duplicate notes not created");
      }

      const duplicateNote_1Values = await NoteItemsHelper.getByNoteId(
        duplicateNote_1.id,
      );
      expect(duplicateNote_1Values.length).toBe(2);
      expect(duplicateNote_1Values[0]?.value).toBe("Value 1");
      expect(duplicateNote_1Values[0]?.complete).toBe(true);
      expect(duplicateNote_1Values[0]?.noteId).toBe(duplicateNote_1.id);
      expect(duplicateNote_1Values[1]?.value).toBe("Value 2");
      expect(duplicateNote_1Values[1]?.complete).toBe(false);

      const duplicateNote_2Values = await NoteItemsHelper.getByNoteId(
        duplicateNote_2.id,
      );
      expect(duplicateNote_2Values.length).toBe(2);
      expect(duplicateNote_2Values[0]?.value).toBe("Value 1");
      expect(duplicateNote_2Values[1]?.value).toBe("Value 2");

      // The original keeps its values untouched
      const originalNote_1Id = noteIds[0];
      if (!originalNote_1Id) {
        throw new Error("Original note not created");
      }
      const originalNote_1Values =
        await NoteItemsHelper.getByNoteId(originalNote_1Id);
      expect(originalNote_1Values.length).toBe(2);
      expect(originalNote_1Values[0]?.value).toBe("Value 1");
      expect(originalNote_1Values[1]?.value).toBe("Value 2");
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create the duplicate's notes with fresh server-generated timestamps", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithNotes();

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      const duplicateNotes = await NotesHelper.getBySpaceId(response.body.id);
      const originalNotes = await NotesHelper.getBySpaceId(spaceId);
      for (const note of duplicateNotes) {
        const originalNote = originalNotes.find((n) => n.name === note.name);
        expect(note.createdAt).not.toBe(originalNote?.createdAt);
        expect(note.updatedAt).toBe(note.createdAt);
      }
    });
  });

  describe("combined", () => {
    it("should duplicate with all notes properties copied at once", async ({
      expect,
    }) => {
      const { spaceId } = await createSpaceWithNotes({
        settings: SpacesNotesSettingsHelper.createBaseData({
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: true,
        }),
      });

      const response = await SpacesHelper.duplicate(spaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      expect(response.body.type).toBe("notes");

      const duplicateSettings =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(response.body.id);
      expect(duplicateSettings?.deleteNoteItemsWithoutConfirm).toBe(false);
      expect(duplicateSettings?.deleteNotesWithoutConfirm).toBe(true);

      const duplicateNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getBySpaceId(response.body.id),
      );
      expect(duplicateNotes.map((n) => n.name)).toEqual([
        "Note 1",
        "Note 2",
      ]);
    });
  });
});
