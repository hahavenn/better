/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { NoteItemsCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/create.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`POST ${NOTE_ITEMS_ENDPOINTS.CREATE(":spaceId", ":noteId")}`, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    user = u;
    Cookie = c;
  });

  describe("id", () => {
    it("shouldn't create note-item without id", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const { id: _id, ...noteItemWithoutId } = NoteItemsHelper.createBaseData(
        noteId,
        {
          value: ApiHelper.generate(),
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemWithoutId,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Id of note item to create must be null",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemWithoutId.value,
      });
    });

    it("shouldn't create note-item with not null id", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        id: ApiHelper.generate(),
      };

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Id of note item to create must be null",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });
  });

  describe("value", () => {
    it("shouldn't create note-item without value", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const { value: _value, ...noteItemWithoutValue } =
        NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemWithoutValue,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'value' must be string",
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(noteId);
      expect(noteItemsDb.length).toBe(0);
    });

    it("shouldn't create note-item with incorrect value", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(noteId),
        value: 123,
      };

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'value' must be string",
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(noteId);
      expect(noteItemsDb.length).toBe(0);
    });
  });

  describe("type", () => {
    it("shouldn't create note-item without type", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const { type: _type, ...noteItemWithoutType } =
        NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemWithoutType,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Invalid note item 'type'");

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemWithoutType.value,
      });
    });

    it("shouldn't create note-item with incorrect type", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        type: "_incorrect_type",
      };

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Invalid note item 'type'");

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });
  });

  describe("complete", () => {
    it("should create note-item with complete: true when note's canBeComplete is true", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
      });

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        complete: true,
        value: ApiHelper.generate(),
      });

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      const createdNoteItem = body.success[0];
      if (!createdNoteItem) {
        throw new Error("Note item not created");
      }

      const noteItem = await NoteItemsHelper.getByIdFromDb(createdNoteItem.id);

      NoteItemsHelper.expectToMatch(noteItemToCreate, noteItem);
    });

    it("should create note-item with complete: false when note's canBeComplete is false", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      const createdNoteItem = body.success[0];
      if (!createdNoteItem) {
        throw new Error("Note item not created");
      }

      const noteItem = await NoteItemsHelper.getByIdFromDb(createdNoteItem.id);

      NoteItemsHelper.expectToMatch(noteItemToCreate, noteItem);
    });

    it("shouldn't create note-item with complete: true when note's canBeComplete is false", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        complete: true,
      };

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' can't be true when note's 'canBeComplete' is false",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });

    it("shouldn't create note-item without complete", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const { complete: _complete, ...noteItemWithoutComplete } =
        NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemWithoutComplete,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' must be boolean",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemWithoutComplete.value,
      });
    });

    it("shouldn't create note-item with incorrect complete", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        complete: "_incorrect",
      };

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' must be boolean",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });
  });

  describe("noteId", () => {
    it("shouldn't create note-item without noteId", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const { noteId: _noteId, ...noteItemWithoutNoteId } =
        NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemWithoutNoteId,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's 'id' must be uuid v4 string",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemWithoutNoteId.value,
      });
    });

    it("shouldn't create note-item with noteId different from given", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const anotherNoteId = "ec300dde-1cd5-4607-8a7b-6bf598f0fb61";

      const noteItemToCreate = NoteItemsHelper.createBaseData(anotherNoteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        `Note item's noteId '${anotherNoteId}' is different from given '${noteId}'`,
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(noteId);
      expect(noteItemsDb.length).toBe(0);
    });

    it("shouldn't create note-item with noteId from another space", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const anotherSpaceId = await SpacesHelper.notes.createOne(
        Cookie,
        user.id,
      );
      const anotherNoteId = await NotesHelper.createOne(anotherSpaceId, Cookie);

      const noteItemToCreate = NoteItemsHelper.createBaseData(anotherNoteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        `Note item's noteId '${anotherNoteId}' is different from given '${noteId}'`,
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });
  });

  describe("tempId", () => {
    it("should create note-items with tempId and map tempIds to created ids", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate_1 = {
        ...NoteItemsHelper.createBaseData(noteId),
        tempId: "temp_note_item_1",
        value: ApiHelper.generate(),
      };
      const noteItemToCreate_2 = {
        ...NoteItemsHelper.createBaseData(noteId),
        tempId: "temp_note_item_2",
        value: ApiHelper.generate(),
      };

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate_1,
          noteItemToCreate_2,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success.find(
        (s) => s.tempId === "temp_note_item_1",
      );
      const created_2 = body.success.find(
        (s) => s.tempId === "temp_note_item_2",
      );
      if (!(created_1 && created_2)) {
        throw new Error("Note items not created");
      }

      const noteItem_1 = await NoteItemsHelper.getByIdFromDb(created_1.id);
      const noteItem_2 = await NoteItemsHelper.getByIdFromDb(created_2.id);

      NoteItemsHelper.expectToMatch(noteItemToCreate_1, noteItem_1);
      NoteItemsHelper.expectToMatch(noteItemToCreate_2, noteItem_2);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create note-item with client-provided createdAt and updatedAt", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const createdAt = "2026-04-26T15:49:30.472Z";
      const updatedAt = "2026-04-26T15:49:31.000Z";
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt,
        updatedAt,
        value: ApiHelper.generate(),
      });

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      const createdNoteItem = body.success[0];
      if (!createdNoteItem) {
        throw new Error("Note item not created");
      }

      const noteItem = await NoteItemsHelper.getByIdFromDb(createdNoteItem.id);
      expect(noteItem.createdAt).toBe(createdAt);
      expect(noteItem.updatedAt).toBe(updatedAt);
    });

    it("should set updatedAt to createdAt when only createdAt provided", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const createdAt = "2026-04-26T15:49:30.472Z";
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt,
        value: ApiHelper.generate(),
      });

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      const createdNoteItem = body.success[0];
      if (!createdNoteItem) {
        throw new Error("Note item not created");
      }

      const noteItem = await NoteItemsHelper.getByIdFromDb(createdNoteItem.id);
      expect(noteItem.createdAt).toBe(createdAt);
      expect(noteItem.updatedAt).toBe(createdAt);
    });

    it("shouldn't create note-item with invalid createdAt", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const value = ApiHelper.generate();
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt: "123",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item's createdAt property must be ISO date string",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-item with createdAt without milliseconds", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const value = ApiHelper.generate();
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt: "2026-04-26T15:49:30Z",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item's createdAt property must be ISO date string",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-item with invalid updatedAt", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const value = ApiHelper.generate();
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        updatedAt: "123",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item's updatedAt property must be ISO date string",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-item with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const value = ApiHelper.generate();
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        updatedAt: "2026-04-26T15:49:30Z",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item's updatedAt property must be ISO date string",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("shouldn't create note-item with updatedAt but without createdAt", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const value = ApiHelper.generate();
      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        createdAt: null,
        updatedAt: "2026-04-26T15:49:30.472Z",
        value,
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Cannot specify updatedAt without createdAt",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value,
      });
    });

    it("should cascade updatedAt to the parent note and space", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      const createdNoteItem = body.success[0];
      if (!createdNoteItem) {
        throw new Error("Note item not created");
      }

      const noteItem = await NoteItemsHelper.getByIdFromDb(createdNoteItem.id);
      const note = await NotesHelper.getByIdFromDb(noteId);
      const space = await SpacesHelper.getByIdFromDb(spaceId);

      // One timestamp per operation: the note and space get the last
      // created value's timestamp
      expect(note.updatedAt).toBe(noteItem.updatedAt);
      expect(space.updatedAt).toBe(noteItem.updatedAt);
    });
  });

  describe("auth", () => {
    it("shouldn't create note-item without authorization", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusMessage).toBe("Unauthorized");

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });

    it("shouldn't create note-item in another user's space", async ({
      expect,
    }) => {
      const { user: foreignUser, Cookie: foreignCookie } =
        await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

      const foreignSpaceId = await SpacesHelper.notes.createOne(
        foreignCookie,
        foreignUser.id,
      );

      const foreignNoteId = await NotesHelper.createOne(
        foreignSpaceId,
        foreignCookie,
      );

      const noteItemToCreate = NoteItemsHelper.createBaseData(foreignNoteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(foreignSpaceId, foreignNoteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(404);
      expect(createResponse.statusMessage).toBe("Space not found");

      await NoteItemsHelper.ensureNotInDb({
        noteId: foreignNoteId,
        value: noteItemToCreate.value,
      });
    });
  });

  describe("other", () => {
    it("should create single note-item", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(1);

      const createdNoteItem = body.success[0];
      if (!createdNoteItem) {
        throw new Error("Note item not created");
      }
      expect(createdNoteItem.tempId).toBeUndefined();

      const noteItem = await NoteItemsHelper.getByIdFromDb(createdNoteItem.id);

      NoteItemsHelper.expectToMatch(noteItemToCreate, noteItem);
    });

    it("should create multiple note-items in one request", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate_1 = {
        ...NoteItemsHelper.createBaseData(noteId),
        value: ApiHelper.generate(),
      };
      const noteItemToCreate_2 = {
        ...NoteItemsHelper.createBaseData(noteId),
        value: ApiHelper.generate(),
      };

      const createResponse = await NoteItemsHelper.create(
        spaceId,
        noteId,
        Cookie,
        [
          noteItemToCreate_1,
          noteItemToCreate_2,
        ],
      );

      expect(createResponse.status).toBe(201);

      const body: NoteItemsCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success[0];
      const created_2 = body.success[1];
      if (!(created_1 && created_2)) {
        throw new Error("Note items not created");
      }

      const noteItem_1 = await NoteItemsHelper.getByIdFromDb(created_1.id);
      const noteItem_2 = await NoteItemsHelper.getByIdFromDb(created_2.id);

      expect(noteItem_1.id).not.toBe(noteItem_2.id);
      NoteItemsHelper.expectToMatch(noteItemToCreate_1, noteItem_1);
      NoteItemsHelper.expectToMatch(noteItemToCreate_2, noteItem_2);
    });

    it("shouldn't create note-item with unexpected property", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(noteId, {
          value: ApiHelper.generate(),
        }),
        unexpectedProperty: "unexpected",
      };

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });

    it("shouldn't create note-items with body not array", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          body: JSON.stringify({}),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Expected data - array of note items to create",
      );
    });

    it("shouldn't create note-item with incorrect spaceId in route", async ({
      expect,
    }) => {
      const noteId = await NotesHelper.createOne(
        await SpacesHelper.notes.createOne(Cookie, user.id),
        Cookie,
      );

      const noteItemToCreate = NoteItemsHelper.createBaseData(noteId, {
        value: ApiHelper.generate(),
      });

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE("incorrect_space_id", noteId),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's id must be uuid v4 string",
      );

      await NoteItemsHelper.ensureNotInDb({
        noteId,
        value: noteItemToCreate.value,
      });
    });

    it("shouldn't create note-item with incorrect noteId in route", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = NoteItemsHelper.createBaseData(
        "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
        {
          value: ApiHelper.generate(),
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, "incorrect_note_id"),
        {
          body: JSON.stringify([
            noteItemToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's 'id' must be uuid v4 string",
      );
    });
  });
});
