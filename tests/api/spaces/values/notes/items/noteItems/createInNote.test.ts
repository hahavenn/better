/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { NotesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/create.js";
import type { NoteDataToCreate } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`POST ${NOTES_ENDPOINTS.CREATE(":spaceId")}`, () => {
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
    it("shouldn't create note with note-item with not null id", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        id: ApiHelper.generate(),
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item without id", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const { id: _id, ...noteItemWithoutId } = NoteItemsHelper.createBaseData(
        null,
        {
          value: ApiHelper.generate(),
        },
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemWithoutId,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("value", () => {
    it("shouldn't create note with note-item without value", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const { value: _value, ...noteItemWithoutValue } =
        NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemWithoutValue,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item with incorrect value", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null),
        value: 123,
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("type", () => {
    it("shouldn't create note with note-item without type", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const { type: _type, ...noteItemWithoutType } =
        NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemWithoutType,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Invalid note item 'type'");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item with incorrect type", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        type: "_incorrect_type",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Invalid note item 'type'");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("complete", () => {
    it("should create note with note-item with complete: true when note's canBeComplete is true", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = NoteItemsHelper.createBaseData(null, {
        complete: true,
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();

      const { data: note } = await NotesHelper.create(
        spaceId,
        {
          spaceId,
          canBeComplete: true,
          name: noteName,
          items: [
            {
              ...noteItemToCreate,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      NotesHelper.expectToMatch(
        {
          ...NotesHelper.createBaseData(spaceId, {
            canBeComplete: true,
            name: noteName,
          }),
        },
        note,
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(note.id);
      expect(noteItemsDb.length).toBe(1);

      const noteItem = noteItemsDb[0];
      if (!noteItem) {
        throw new Error("Note item not found");
      }
      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate,
          noteId: note.id,
        },
        noteItem,
      );
    });

    it("should create note with note-item with complete: false when note's canBeComplete is false", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();

      const { data: note } = await NotesHelper.create(
        spaceId,
        {
          spaceId,
          name: noteName,
          items: [
            {
              ...noteItemToCreate,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      NotesHelper.expectToMatch(
        {
          ...NotesHelper.createBaseData(spaceId, {
            name: noteName,
          }),
        },
        note,
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(note.id);
      expect(noteItemsDb.length).toBe(1);

      const noteItem = noteItemsDb[0];
      if (!noteItem) {
        throw new Error("Note item not found");
      }
      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate,
          noteId: note.id,
        },
        noteItem,
      );
    });

    it("shouldn't create note with note-item with complete: true when note's canBeComplete is false", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null),
        complete: true,
        value: ApiHelper.generate(),
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item with incorrect complete", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        complete: "_incorrect",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("noteId", () => {
    it("shouldn't create note with note-item with not null noteId", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        noteId: "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "NoteId of note to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item without noteId", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const { noteId: _noteId, ...noteItemWithoutNoteId } =
        NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemWithoutNoteId,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "NoteId of note to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("tempId", () => {
    it("should create notes with tempId and map tempIds to created ids", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate_1 = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
        tempId: "temp_note_1",
        items: [],
      });
      const noteToCreate_2 = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
        tempId: "temp_note_2",
        items: [],
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate_1,
            noteToCreate_2,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success.find((s) => s.tempId === "temp_note_1");
      const created_2 = body.success.find((s) => s.tempId === "temp_note_2");
      if (!(created_1 && created_2)) {
        throw new Error("Notes not created");
      }

      const note_1 = await NotesHelper.getByIdFromDb(created_1.id);
      const note_2 = await NotesHelper.getByIdFromDb(created_2.id);

      NotesHelper.expectToMatch(noteToCreate_1, note_1);
      NotesHelper.expectToMatch(noteToCreate_2, note_2);
    });
  });

  describe("auth", () => {
    it("shouldn't create note with note-item without authorization", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusMessage).toBe("Unauthorized");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item in another user's space", async ({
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

      const noteItemToCreate = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(foreignSpaceId, {
        name: noteName,
        items: [
          {
            ...noteItemToCreate,
            noteId: null,
          },
        ],
      });

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(foreignSpaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(404);
      expect(createResponse.statusMessage).toBe("Space not found");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId: foreignSpaceId,
      });
    });
  });

  describe("other", () => {
    it("should create single note with single note-item", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
      };

      const noteName = ApiHelper.generate();

      const { data: note } = await NotesHelper.create(
        spaceId,
        {
          spaceId,
          name: noteName,
          items: [
            {
              ...noteItemToCreate,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      NotesHelper.expectToMatch(
        {
          ...NotesHelper.createBaseData(spaceId, {
            name: noteName,
          }),
        },
        note,
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(note.id);
      expect(noteItemsDb.length).toBe(1);

      const noteItem = noteItemsDb[0];
      if (!noteItem) {
        throw new Error("Note item not found");
      }
      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate,
          noteId: note.id,
        },
        noteItem,
      );
    });

    it("should create note with multiple note-items in one request", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate_1 = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });
      const noteItemToCreate_2 = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const { data: note } = await NotesHelper.create(
        spaceId,
        {
          spaceId,
          name: ApiHelper.generate(),
          items: [
            {
              ...noteItemToCreate_1,
              noteId: null,
            },
            {
              ...noteItemToCreate_2,
              noteId: null,
            },
          ],
        },
        Cookie,
      );

      const noteItemsDb = await NoteItemsHelper.getByNoteId(note.id);
      expect(noteItemsDb.length).toBe(2);

      const noteItem_1 = noteItemsDb.find(
        (nv) => nv.value === noteItemToCreate_1.value,
      );
      const noteItem_2 = noteItemsDb.find(
        (nv) => nv.value === noteItemToCreate_2.value,
      );
      if (!(noteItem_1 && noteItem_2)) {
        throw new Error("Note item not found");
      }

      expect(noteItem_1.id).not.toBe(noteItem_2.id);
      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate_1,
          noteId: note.id,
        },
        noteItem_1,
      );
      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate_2,
          noteId: note.id,
        },
        noteItem_2,
      );
    });

    it("should create multiple notes with note-items in one request", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate_1 = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });
      const noteItemToCreate_2 = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteToCreate_1: NoteDataToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: ApiHelper.generate(),
        }),
        spaceId,
        items: [
          {
            ...noteItemToCreate_1,
            noteId: null,
          },
        ],
      };
      const noteToCreate_2: NoteDataToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: ApiHelper.generate(),
        }),
        spaceId,
        items: [
          {
            ...noteItemToCreate_2,
            noteId: null,
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate_1,
            noteToCreate_2,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(2);

      const created_1 = body.success[0];
      const created_2 = body.success[1];
      if (!(created_1 && created_2)) {
        throw new Error("Notes not created");
      }

      const note_1 = await NotesHelper.getByIdFromDb(created_1.id);
      const note_2 = await NotesHelper.getByIdFromDb(created_2.id);

      expect(note_1.afterId).toBeNull();
      expect(note_2.afterId).toBe(note_1.id);
      expect(note_1.id).not.toBe(note_2.id);

      NotesHelper.expectToMatch(noteToCreate_1, note_1);
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_2,
          afterId: note_1.id,
        },
        note_2,
      );

      const noteItemsDb_1 = await NoteItemsHelper.getByNoteId(note_1.id);
      const noteItemsDb_2 = await NoteItemsHelper.getByNoteId(note_2.id);
      expect(noteItemsDb_1.length).toBe(1);
      expect(noteItemsDb_2.length).toBe(1);

      const noteItem_1 = noteItemsDb_1[0];
      const noteItem_2 = noteItemsDb_2[0];
      if (!(noteItem_1 && noteItem_2)) {
        throw new Error("Note item not found");
      }

      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate_1,
          noteId: note_1.id,
        },
        noteItem_1,
      );
      NoteItemsHelper.expectToMatch(
        {
          ...noteItemToCreate_2,
          noteId: note_2.id,
        },
        noteItem_2,
      );
    });

    it("shouldn't create note with note-item with unexpected property", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        unexpectedProperty: "unexpected",
      };

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        items: [
          noteItemToCreate,
        ],
      };

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(spaceId),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with note-item with incorrect spaceId in route", async ({
      expect,
    }) => {
      const noteItemToCreate = NoteItemsHelper.createBaseData(null, {
        value: ApiHelper.generate(),
      });

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(
        "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
        {
          name: noteName,
          items: [
            {
              ...noteItemToCreate,
              noteId: null,
            },
          ],
        },
      );

      const createResponse = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE("incorrect_space_id"),
        {
          body: JSON.stringify([
            noteToCreate,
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

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId: "ec300dde-1cd5-4607-8a7b-6bf598f0fb61",
      });
    });
  });
});
