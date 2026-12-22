/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectPalette, it } from "vitest";

import type { NotesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/create.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";
import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/spaces/values/notes/index.js";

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

  function createNotes(spaceId: string, notes: unknown) {
    return ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(spaceId), {
      body: JSON.stringify(notes),
      headers: {
        Cookie,
      },
      method: "POST",
    });
  }

  describe("id", () => {
    it("shouldn't create note with incorrect id", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        id: "incorrect_id",
      };

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Id of note to create must be null",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("name", () => {
    it("should create note with null name", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        name: null,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      expect(note.name).toBeNull();
    });

    it("shouldn't create note without name", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const { name: _name, ...noteWithoutName } =
        NotesHelper.createBaseData(spaceId);

      const createResponse = await createNotes(spaceId, [
        noteWithoutName,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Note name must be string");

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(0);
    });

    it("shouldn't create note with incorrect name", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId),
        name: 1,
      };

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe("Note name must be string");

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(0);
    });

    it("shouldn't create note with name longer than max", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = "n".repeat(MAX_NOTE_NAME_LENGTH + 1);
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        name: noteName,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("canBeComplete", () => {
    it("shouldn't create note without canBeComplete", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const { canBeComplete: _canBeComplete, ...noteWithoutCanBeComplete } =
        NotesHelper.createBaseData(spaceId, {
          name: noteName,
        });

      const createResponse = await createNotes(spaceId, [
        noteWithoutCanBeComplete,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note 'canBeComplete' must be boolean",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with incorrect canBeComplete", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        canBeComplete: "_incorrect",
      };

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note 'canBeComplete' must be boolean",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("values", () => {
    it("shouldn't create note without items", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const { items: _items, ...noteWithoutItems } = NotesHelper.createBaseData(
        spaceId,
        {
          name: noteName,
        },
      );

      const createResponse = await createNotes(spaceId, [
        noteWithoutItems,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's items must be NoteItems to create",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("spaceId", () => {
    it("shouldn't create note without spaceId", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const { spaceId: _spaceId, ...noteWithoutSpaceId } =
        NotesHelper.createBaseData(spaceId, {
          name: noteName,
        });

      const createResponse = await createNotes(spaceId, [
        noteWithoutSpaceId,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Space's id must be uuid v4 string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with spaceId different from given", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const anotherSpaceId = "ec300de8-1cd5-4607-8a7b-6bf598f0fb61";

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(anotherSpaceId, {
        name: noteName,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        `Note's spaceId '${anotherSpaceId}' is different from given '${spaceId}'`,
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("palette", () => {
    it.each([
      null,
      "neutral",
      "forest",
      "aubergine",
    ] as const)("persists the nullable fixed palette %s", async (palette) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        palette,
      });
      const response = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expectPalette(response.status).toBe(201);
      const body: NotesCreateResponse = await response.json();
      const note = await NotesHelper.getByIdFromDb(body.success[0]?.id);
      NotesHelper.expectToMatch(noteToCreate, note);
    });

    it.each(
      [
        "random",
        "#ff0000",
        "unknown",
        42,
        {},
        [],
      ].map((palette) => ({
        palette,
      })),
    )(
      "rejects unsupported palette %j without inserting a note",
      async ({ palette }) => {
        const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
        const response = await createNotes(spaceId, [
          {
            ...NotesHelper.createBaseData(spaceId),
            palette,
          },
        ]);
        expectPalette(response.status).toBe(400);
        expectPalette(await NotesHelper.getBySpaceId(spaceId)).toEqual([]);
      },
    );

    it("requires the palette key even when inheriting the theme", async () => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
      const { palette: _palette, ...withoutPalette } =
        NotesHelper.createBaseData(spaceId);
      const response = await createNotes(spaceId, [
        withoutPalette,
      ]);
      expectPalette(response.status).toBe(400);
      expectPalette(await NotesHelper.getBySpaceId(spaceId)).toEqual([]);
    });
  });

  describe("afterId", () => {
    it("should create note with set afterId", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate_1 = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse_1 = await createNotes(spaceId, [
        noteToCreate_1,
      ]);
      expect(createResponse_1.status).toBe(201);

      const body_1: NotesCreateResponse = await createResponse_1.json();
      const noteId_1 = body_1.success[0]?.id;
      if (!noteId_1) {
        throw new Error("Note not created");
      }

      const noteToCreate_2 = NotesHelper.createBaseData(spaceId, {
        afterId: noteId_1,
        name: ApiHelper.generate(),
      });

      const createResponse_2 = await createNotes(spaceId, [
        noteToCreate_2,
      ]);
      expect(createResponse_2.status).toBe(201);

      const body_2: NotesCreateResponse = await createResponse_2.json();
      const noteId_2 = body_2.success[0]?.id;
      if (!noteId_2) {
        throw new Error("Note not created");
      }

      const note_2 = await NotesHelper.getByIdFromDb(noteId_2);
      expect(note_2.afterId).toBe(noteId_1);
    });

    it("should create note with null afterId", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        afterId: null,
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      NotesHelper.expectToMatch(noteToCreate, note);
      expect(note.afterId).toBeNull();
    });

    it("shouldn't create note with incorrect afterId", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        afterId: "incorrect_afterId",
        name: noteName,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's 'id' must be uuid v4 string",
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
      });
      const noteToCreate_2 = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
        tempId: "temp_note_2",
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate_1,
        noteToCreate_2,
      ]);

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

  describe("createdAt & updatedAt", () => {
    it("should create note with client-provided createdAt and updatedAt", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const createdAt = "2026-04-26T15:49:30.472Z";
      const updatedAt = "2026-04-26T15:49:31.000Z";
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt,
        name: ApiHelper.generate(),
        updatedAt,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      expect(note.createdAt).toBe(createdAt);
      expect(note.updatedAt).toBe(updatedAt);
    });

    it("should set updatedAt to createdAt when only createdAt provided", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const createdAt = "2026-04-26T15:49:30.472Z";
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt,
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      expect(note.createdAt).toBe(createdAt);
      expect(note.updatedAt).toBe(createdAt);
    });

    it("shouldn't create note with invalid createdAt", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt: "123",
        name: noteName,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's createdAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with createdAt without milliseconds", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt: "2026-04-26T15:49:30Z",
        name: noteName,
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's createdAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with invalid updatedAt", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        name: noteName,
        updatedAt: "123",
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's updatedAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt: "2026-04-26T15:49:30.472Z",
        name: noteName,
        updatedAt: "2026-04-26T15:49:30Z",
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note's updatedAt property must be ISO date string",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create note with updatedAt but without createdAt", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        createdAt: null,
        name: noteName,
        updatedAt: "2026-04-26T15:49:30.472Z",
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Cannot specify updatedAt without createdAt",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("should cascade updatedAt to space when creating note in existing space", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      const space = await SpacesHelper.getByIdFromDb(spaceId);

      // One timestamp per operation: the space gets the last created
      // note's timestamp
      expect(space.updatedAt).toBe(note.updatedAt);
    });
  });

  describe("auth", () => {
    it("shouldn't create note without authorization", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        name: noteName,
      });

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

    it("shouldn't create note in another user's space", async ({ expect }) => {
      const { user: foreignUser, Cookie: foreignCookie } =
        await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

      const foreignSpaceId = await SpacesHelper.notes.createOne(
        foreignCookie,
        foreignUser.id,
      );

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(foreignSpaceId, {
        name: noteName,
      });

      const createResponse = await createNotes(foreignSpaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(404);
      expect(createResponse.statusMessage).toBe("Space not found");

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId: foreignSpaceId,
      });
    });
  });

  describe("combined", () => {
    it("should create note with canBeComplete: true and completed items", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        canBeComplete: true,
        name: ApiHelper.generate(),
        items: [
          {
            ...NoteItemsHelper.createBaseData(null, {
              complete: true,
            }),
            noteId: null,
          },
        ],
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      const note = await NotesHelper.getByIdFromDb(createdNote.id);
      NotesHelper.expectToMatch(noteToCreate, note);
    });

    it("shouldn't create note with completed item when note's canBeComplete is false", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        canBeComplete: false,
        name: noteName,
        items: [
          {
            ...NoteItemsHelper.createBaseData(null, {
              complete: true,
            }),
            noteId: null,
          },
        ],
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Note item 'complete' can't be true when note's 'canBeComplete' is false",
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });
  });

  describe("other", () => {
    it("should create single note", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);

      expect(createResponse.status).toBe(201);

      const body: NotesCreateResponse = await createResponse.json();
      expect(body.success.length).toBe(1);

      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }
      expect(createdNote.tempId).toBeUndefined();

      const note = await NotesHelper.getByIdFromDb(createdNote.id);

      NotesHelper.expectToMatch(noteToCreate, note);
    });

    it("should create multiple notes in one request", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteToCreate_1 = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
      });
      const noteToCreate_2 = NotesHelper.createBaseData(spaceId, {
        name: ApiHelper.generate(),
      });

      const createResponse = await createNotes(spaceId, [
        noteToCreate_1,
        noteToCreate_2,
      ]);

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
      NotesHelper.expectToMatch(noteToCreate_2, note_2);
    });

    it("shouldn't create note with unexpected property", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const noteName = ApiHelper.generate();
      const noteToCreate = {
        ...NotesHelper.createBaseData(spaceId, {
          name: noteName,
        }),
        unexpectedProperty: "unexpected",
      };

      const createResponse = await createNotes(spaceId, [
        noteToCreate,
      ]);
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await NotesHelper.ensureNotInDb({
        name: noteName,
        spaceId,
      });
    });

    it("shouldn't create notes with body not array", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);

      const createResponse = await createNotes(spaceId, {});
      expect(createResponse.status).toBe(400);
      expect(createResponse.statusMessage).toBe(
        "Expected data - array of notes to create",
      );

      const notesDb = await NotesHelper.getBySpaceId(spaceId);
      expect(notesDb.length).toBe(0);
    });

    it("shouldn't create note with incorrect spaceId in route", async ({
      expect,
    }) => {
      const noteName = ApiHelper.generate();
      const spaceId = "ec300de8-1cd5-4607-8a7b-6bf598f0fb61";
      const noteToCreate = NotesHelper.createBaseData(spaceId, {
        name: noteName,
      });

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
        spaceId,
      });
    });
  });
});
