/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { SpacesGetFullResponse } from "~~/shared/apiResponses/spaces/getFull.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.GET_FULL.name} (note items)`, () => {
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

  describe("createdAt & updatedAt", () => {
    it("should return note-items ordered by createdAt (new ones last)", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      // Deterministic ascending client-provided timestamps (server-generated
      // ones are covered by prepareToCreate unit tests)
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        createdAt: "2026-04-26T15:49:30.472Z",
        value: "Value_1",
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        createdAt: "2026-04-26T15:49:30.500Z",
        value: "Value_2",
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        createdAt: "2026-04-26T15:49:30.900Z",
        value: "Value_3",
      });

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetFullResponse = await response.json();
      if (body.type !== "notes") {
        throw new Error("Expected a Notes space");
      }
      expect(response.status).toBe(200);

      const note = body.values.find((n) => n.id === noteId);
      if (!note) {
        throw new Error("Note not found in space values");
      }

      // Items come in creation order: new ones go last
      expect(note.items.map((item) => item.value)).toEqual([
        "Value_1",
        "Value_2",
        "Value_3",
      ]);
    });

    it("should place an item with server-generated createdAt after items with older client-provided ones", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      // An old client-provided timestamp goes first, the server-generated one
      // (current time) goes last
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        createdAt: "2020-01-01T00:00:00.000Z",
        value: "Value_old",
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        value: "Value_new",
      });

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetFullResponse = await response.json();
      if (body.type !== "notes") {
        throw new Error("Expected a Notes space");
      }
      expect(response.status).toBe(200);

      const note = body.values.find((n) => n.id === noteId);
      if (!note) {
        throw new Error("Note not found in space values");
      }

      expect(note.items.map((item) => item.value)).toEqual([
        "Value_old",
        "Value_new",
      ]);
    });
  });

  describe("other", () => {
    it("should return full space with notes containing note-items", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const noteId_1 = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
        name: "Note_1",
      });
      const noteId_2 = await NotesHelper.createOne(spaceId, Cookie, {
        name: "Note_2",
      });

      const noteItemToCreate_1_1 = NoteItemsHelper.createBaseData(noteId_1, {
        complete: true,
        value: "Value_1_1",
      });
      const noteItemToCreate_2_1 = NoteItemsHelper.createBaseData(noteId_2, {
        value: "Value_2_1",
      });
      const noteItemToCreate_2_2 = NoteItemsHelper.createBaseData(noteId_2, {
        value: "Value_2_2",
      });

      await NoteItemsHelper.createOne(
        spaceId,
        noteId_1,
        Cookie,
        noteItemToCreate_1_1,
      );
      await NoteItemsHelper.createOne(
        spaceId,
        noteId_2,
        Cookie,
        noteItemToCreate_2_1,
      );
      await NoteItemsHelper.createOne(
        spaceId,
        noteId_2,
        Cookie,
        noteItemToCreate_2_2,
      );

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetFullResponse = await response.json();
      if (body.type !== "notes") {
        throw new Error("Expected a Notes space");
      }
      expect(response.status).toBe(200);
      expect(body.values).toHaveLength(2);

      const note_1 = body.values.find((note) => note.id === noteId_1);
      const note_2 = body.values.find((note) => note.id === noteId_2);
      if (!(note_1 && note_2)) {
        throw new Error("Notes not found in space values");
      }

      expect(note_1.items).toHaveLength(1);
      expect(note_2.items).toHaveLength(2);

      const noteItem_1_1 = note_1.items[0];
      if (!noteItem_1_1) {
        throw new Error("Note item not found");
      }
      NoteItemsHelper.expectToMatch(noteItemToCreate_1_1, noteItem_1_1);

      const noteItem_2_1 = note_2.items.find(
        (item) => item.value === noteItemToCreate_2_1.value,
      );
      const noteItem_2_2 = note_2.items.find(
        (item) => item.value === noteItemToCreate_2_2.value,
      );
      if (!(noteItem_2_1 && noteItem_2_2)) {
        throw new Error("Note items not found");
      }

      NoteItemsHelper.expectToMatch(noteItemToCreate_2_1, noteItem_2_1);
      NoteItemsHelper.expectToMatch(noteItemToCreate_2_2, noteItem_2_2);
    });

    it("should not return note-items of other notes", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const noteId_1 = await NotesHelper.createOne(spaceId, Cookie);
      await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId_1);
      await NoteItemsHelper.createOne(
        spaceId,
        noteId_1,
        Cookie,
        noteItemToCreate,
      );

      const response = await ApiHelper.fetch(
        SPACES_ENDPOINTS.GET_FULL(spaceId),
        {
          headers: {
            Cookie,
          },
          method: "GET",
        },
      );

      const body: SpacesGetFullResponse = await response.json();
      if (body.type !== "notes") {
        throw new Error("Expected a Notes space");
      }
      expect(response.status).toBe(200);
      expect(body.values).toHaveLength(2);

      const notesWithItems = body.values.filter(
        (note) => note.items.length > 0,
      );
      expect(notesWithItems).toHaveLength(1);

      const noteWithItems = notesWithItems[0];
      if (!noteWithItems) {
        throw new Error("Note with items not found");
      }
      expect(noteWithItems.id).toBe(noteId_1);

      const noteItem = noteWithItems.items[0];
      if (!noteItem) {
        throw new Error("Note item not found");
      }
      NoteItemsHelper.expectToMatch(noteItemToCreate, noteItem);
    });
  });
});
