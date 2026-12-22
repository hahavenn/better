/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { SpacesCreateResponse } from "~~/shared/apiResponses/spaces/create.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";
import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/spaces/values/notes/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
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
    it("shouldn't create space with note with not null id", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(null),
            id: ApiHelper.generate(),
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
        "Id of note to create must be null",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("name", () => {
    it("should create space with note with null name", async ({ expect }) => {
      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        name: null,
        spaceId: null,
      };

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate,
        ],
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      const body: SpacesCreateResponse = await createResponse.json();
      expect(createResponse.status).toBe(201);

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
    });

    it("shouldn't create space with note with name longer than max", async ({
      expect,
    }) => {
      const name = "n".repeat(MAX_NOTE_NAME_LENGTH + 1);

      const noteToCreate = {
        ...NotesHelper.createBaseData(),
        name,
        spaceId: null,
      };

      const spaceName = ApiHelper.generate();

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: spaceName,
        values: [
          noteToCreate,
        ],
      });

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
        `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
      );

      await SpacesHelper.ensureNotInDb({
        name: spaceName,
      });
    });

    it("shouldn't create space with note without name", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            afterId: null,
            id: null,
            items: [],
            spaceId: null,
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
      expect(createResponse.statusMessage).toBe("Note name must be string");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("spaceId", () => {
    it("shouldn't create space with note with not null spaceId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          NotesHelper.createBaseData("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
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
        "Note's spaceId must be null when creating note inside space",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("other", () => {
    it("should create space with single note", async ({ expect }) => {
      const noteToCreate = {
        ...NotesHelper.createBaseData(null),
        spaceId: null,
      };

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate,
        ],
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      const body: SpacesCreateResponse = await createResponse.json();
      expect(createResponse.status).toBe(201);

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
    });

    it("should create space with multiple notes in one request", async ({
      expect,
    }) => {
      const noteToCreate_1 = {
        ...NotesHelper.createBaseData(),
        name: ApiHelper.generate(),
        spaceId: null,
      };
      const noteToCreate_2 = {
        ...NotesHelper.createBaseData(),
        name: ApiHelper.generate(),
        spaceId: null,
      };

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        values: [
          noteToCreate_1,
          noteToCreate_2,
        ],
      });

      const createResponse = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      const body: SpacesCreateResponse = await createResponse.json();
      expect(createResponse.status).toBe(201);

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
    });

    it("shouldn't create space with note with unexpected property", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        values: [
          {
            ...NotesHelper.createBaseData(null),
            unexpectedProperty: "unexpected",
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
