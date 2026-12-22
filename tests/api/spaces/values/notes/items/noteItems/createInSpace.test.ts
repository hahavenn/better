/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(SPACES_ENDPOINTS.CREATE, () => {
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
    it("shouldn't create space with note-item with not null id", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Id of note item to create must be null",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with note-item without id", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Id of note item to create must be null",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("value", () => {
    it("shouldn't create space with note-item without value", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "text",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'value' must be string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with note-item with incorrect value", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "text",
                value: 123,
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'value' must be string",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("type", () => {
    it("shouldn't create space with note-item without type", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                noteId: null,
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Invalid note item 'type'");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with note-item with incorrect type", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "_incorrect_type",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Invalid note item 'type'");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("complete", () => {
    it("should create space with note-item with complete: true when note's canBeComplete is true", async ({
      expect,
    }) => {
      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null),
        complete: true,
        noteId: null,
        value: ApiHelper.generate(),
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(null, {
          canBeComplete: true,
        }),
        items: [
          noteItemToCreate,
        ],
        spaceId: null,
      };

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const spaceId = body.success[0]?.id;
      if (!spaceId) {
        throw new Error("Space not created");
      }

      const space = await SpacesHelper.getByIdFromDb(spaceId);
      SpacesHelper.expectToMatch(toCreate, space);

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          spaceId,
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

    it("should create space with note-item with complete: false when note's canBeComplete is false", async ({
      expect,
    }) => {
      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null),
        complete: false,
        noteId: null,
        value: ApiHelper.generate(),
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        items: [
          noteItemToCreate,
        ],
        spaceId: null,
      };

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const spaceId = body.success[0]?.id;
      if (!spaceId) {
        throw new Error("Space not created");
      }

      const space = await SpacesHelper.getByIdFromDb(spaceId);
      SpacesHelper.expectToMatch(toCreate, space);

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          spaceId,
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

    it("shouldn't create space with note-item with complete: true when note's canBeComplete is false", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: true,
                createdAt: null,
                id: null,
                noteId: null,
                type: "text",
                updatedAt: null,
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' can't be true when note's 'canBeComplete' is false",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with note-item without complete", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                id: null,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' must be boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with note-item with incorrect complete", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: "_incorrect",
                id: null,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' must be boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("noteId", () => {
    it("shouldn't create space with note-item with not null noteId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                noteId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "NoteId of note to create must be null",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create space with note-item without noteId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "NoteId of note to create must be null",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("auth", () => {
    it("shouldn't create space with note-item without authorization", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                id: null,
                noteId: null,
                type: "text",
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        method: "POST",
      });

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusMessage).toBe("Unauthorized");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("other", () => {
    it("should create space with note with single note-item", async ({
      expect,
    }) => {
      const noteItemToCreate = {
        ...NoteItemsHelper.createBaseData(null, {
          value: ApiHelper.generate(),
        }),
        noteId: null,
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        items: [
          noteItemToCreate,
        ],
        spaceId: null,
      };

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const spaceId = body.success[0]?.id;
      if (!spaceId) {
        throw new Error("Space not created");
      }

      const space = await SpacesHelper.getByIdFromDb(spaceId);
      SpacesHelper.expectToMatch(toCreate, space);

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          spaceId,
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

    it("should create space with note with multiple note-items in one request", async ({
      expect,
    }) => {
      const noteItemToCreate_1 = {
        ...NoteItemsHelper.createBaseData(null),
        noteId: null,
        value: ApiHelper.generate(),
      };
      const noteItemToCreate_2 = {
        ...NoteItemsHelper.createBaseData(null),
        noteId: null,
        value: ApiHelper.generate(),
      };

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        items: [
          noteItemToCreate_1,
          noteItemToCreate_2,
        ],
        spaceId: null,
      };

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name: ApiHelper.generate(),
        }),
        values: [
          noteToCreate,
        ],
      };

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const spaceId = body.success[0]?.id;
      if (!spaceId) {
        throw new Error("Space not created");
      }

      const space = await SpacesHelper.getByIdFromDb(spaceId);
      SpacesHelper.expectToMatch(toCreate, space);

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(1);

      const note = notesDb[0];
      if (!note) {
        throw new Error("Note not found");
      }
      NotesHelper.expectToMatch(
        {
          ...noteToCreate,
          spaceId,
        },
        note,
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

    it("should create space with multiple notes with note-items", async ({
      expect,
    }) => {
      const noteItemToCreate_1 = {
        ...NoteItemsHelper.createBaseData(null),
        value: ApiHelper.generate(),
      };
      const noteItemToCreate_2 = {
        ...NoteItemsHelper.createBaseData(null),
        value: ApiHelper.generate(),
      };

      const noteToCreate_1 = {
        ...NotesHelper.createBaseData(),
        name: ApiHelper.generate(),
        items: [
          {
            ...noteItemToCreate_1,
            noteId: null,
          },
        ],
        spaceId: null,
      };
      const noteToCreate_2 = {
        ...NotesHelper.createBaseData(),
        name: ApiHelper.generate(),
        items: [
          {
            ...noteItemToCreate_2,
            noteId: null,
          },
        ],
        spaceId: null,
      };

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate_1,
          noteToCreate_2,
        ],
      });

      const { data: body, status } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);

      const spaceId = body.success[0]?.id;
      if (!spaceId) {
        throw new Error("Space not created");
      }

      const space = await SpacesHelper.getByIdFromDb(spaceId);
      SpacesHelper.expectToMatch(toCreate, space);

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(2);

      const note_1 = notesDb.find((n) => n.name === noteToCreate_1.name);
      const note_2 = notesDb.find((n) => n.name === noteToCreate_2.name);
      if (!(note_1 && note_2)) {
        throw new Error("Note not found");
      }

      expect(note_1.afterId).toBeNull();
      expect(note_2.afterId).toBe(note_1.id);
      expect(note_1.id).not.toBe(note_2.id);

      NotesHelper.expectToMatch(
        {
          ...noteToCreate_1,
          spaceId,
        },
        note_1,
      );
      NotesHelper.expectToMatch(
        {
          ...noteToCreate_2,
          afterId: note_1.id,
          spaceId,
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

    it("shouldn't create space with note-item with unexpected property", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(),
            items: [
              {
                complete: false,
                createdAt: null,
                id: null,
                noteId: null,
                type: "text",
                unexpectedProperty: "unexpected",
                updatedAt: null,
                value: "Value_1",
              },
            ],
          },
        ],
      };

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });
});
