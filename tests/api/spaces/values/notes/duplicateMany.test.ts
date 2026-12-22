/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectResult, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.DUPLICATE_MANY.name, () => {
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

  describe("palette", () => {
    it.each([
      "selected",
      "all",
    ] as const)(
      "preserves fixed and inherited palettes in %s mode",
      async (mode) => {
        const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
        const fixed = await NotesHelper.createOne(spaceId, Cookie, {
          name: "Fixed",
          palette: "forest",
        });
        const inherited = await NotesHelper.createOne(spaceId, Cookie, {
          name: "Inherited",
          palette: null,
          afterId: fixed,
        });
        const result = await NotesHelper.duplicateMany(
          spaceId,
          mode === "all"
            ? null
            : [
                fixed,
                inherited,
              ],
          Cookie,
        );
        expectResult(result.status).toBe(201);
        expectResult(result.body?.map((note) => note.palette)).toEqual([
          "forest",
          null,
        ]);
        const fixedCopy = result.body?.[0];
        const inheritedCopy = result.body?.[1];
        expectResult(
          (await NotesHelper.getByIdFromDb(fixedCopy?.id)).palette,
        ).toBe("forest");
        expectResult(
          (await NotesHelper.getByIdFromDb(inheritedCopy?.id)).palette,
        ).toBeNull();
      },
    );
  });

  describe("afterId", () => {
    it("places adjacent duplicates immediately before their originals in source order", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstId = await NotesHelper.createOne(spaceId, Cookie, {
        name: "First",
      });
      const secondId = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: firstId,
        name: "Second",
      });
      const thirdId = await NotesHelper.createOne(spaceId, Cookie, {
        afterId: secondId,
        name: "Third",
      });

      const response = await NotesHelper.duplicateMany(
        spaceId,
        [
          thirdId,
          secondId,
        ],
        Cookie,
      );

      expect(response.status).toBe(201);
      expect(response.body?.map((note) => note.name)).toEqual([
        "Second",
        "Third",
      ]);
      const secondDuplicate = response.body?.[0];
      const thirdDuplicate = response.body?.[1];
      expect(secondDuplicate?.afterId).toBe(firstId);
      expect(thirdDuplicate?.afterId).toBe(secondId);

      const notes = await NotesHelper.getBySpaceId(spaceId);
      expect(
        SharedNotesHelper.sortByAfterId(notes).map((note) => note.id),
      ).toEqual([
        firstId,
        secondDuplicate?.id,
        secondId,
        thirdDuplicate?.id,
        thirdId,
      ]);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("creates fresh identities and touches the space once", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
        name: "Original",
      });
      const itemId = await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        complete: true,
        value: "Completed value",
      });
      const original = await NotesHelper.getByIdFromDb(noteId);
      const originalItem = await NoteItemsHelper.getByIdFromDb(itemId);

      const response = await NotesHelper.duplicateMany(
        spaceId,
        [
          noteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(201);
      const duplicate = response.body?.[0];
      const duplicateItem = duplicate?.items[0];
      expect(duplicate?.id).not.toBe(original.id);
      expect(duplicate?.createdAt)._toBeISODate();
      expect(duplicate?.createdAt).not.toBe(original.createdAt);
      expect(duplicateItem?.id).not.toBe(originalItem.id);
      expect(duplicateItem?.noteId).toBe(duplicate?.id);
      expect(duplicateItem?.createdAt)._toBeISODate();
      expect(duplicateItem?.createdAt).not.toBe(originalItem.createdAt);

      const space = await SpacesHelper.getByIdFromDb(spaceId);
      expect(space.updatedAt).toBe(duplicate?.updatedAt);
      const updatedOriginal = await NotesHelper.getByIdFromDb(noteId);
      expect(updatedOriginal.updatedAt).toBe(duplicate?.updatedAt);
    });

    it("does not touch an empty space in duplicate-all mode", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await NotesHelper.duplicateMany(spaceId, null, Cookie);

      expect(response.status).toBe(201);
      expect(response.body).toEqual([]);
      const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
      expect(spaceAfter.updatedAt).toBe(spaceBefore.updatedAt);
    });
  });

  describe("auth", () => {
    it("fails without auth", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DUPLICATE_MANY(spaceId),
        {
          body: JSON.stringify([
            noteId,
          ]),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect((await NotesHelper.getBySpaceId(spaceId)).length).toBe(1);
    });

    it("hides a space owned by another user", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.duplicateMany(
        spaceId,
        [
          noteId,
        ],
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
      expect((await NotesHelper.getBySpaceId(spaceId)).length).toBe(1);
    });

    it("creates nothing when one selected note belongs to another space", async ({
      expect,
    }) => {
      const firstSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const secondSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstNoteId = await NotesHelper.createOne(firstSpaceId, Cookie);
      const foreignNoteId = await NotesHelper.createOne(secondSpaceId, Cookie);

      const response = await NotesHelper.duplicateMany(
        firstSpaceId,
        [
          firstNoteId,
          foreignNoteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
      expect((await NotesHelper.getBySpaceId(firstSpaceId)).length).toBe(1);
      expect((await NotesHelper.getBySpaceId(secondSpaceId)).length).toBe(1);
    });
  });

  describe("other", () => {
    it("duplicates selected notes with complete values and preserves unselected notes", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const selectedId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
        name: "Selected",
      });
      const preservedId = await NotesHelper.createOne(spaceId, Cookie, {
        name: "Preserved",
      });
      await NoteItemsHelper.createOne(spaceId, selectedId, Cookie, {
        complete: true,
        value: "Selected value",
      });

      const response = await NotesHelper.duplicateMany(
        spaceId,
        [
          selectedId,
        ],
        Cookie,
      );

      expect(response.status).toBe(201);
      expect(response.body).toHaveLength(1);
      expect(response.body?.[0]).toMatchObject({
        canBeComplete: true,
        name: "Selected",
        items: [
          {
            complete: true,
            type: "text",
            value: "Selected value",
          },
        ],
        spaceId,
      });
      expect((await NotesHelper.getByIdFromDb(preservedId)).name).toBe(
        "Preserved",
      );
    });

    it("duplicates every note only with explicit duplicate-all", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstId = await NotesHelper.createOne(spaceId, Cookie, {
        name: "First",
      });
      const secondId = await NotesHelper.createOne(spaceId, Cookie, {
        name: "Second",
      });

      const response = await NotesHelper.duplicateMany(spaceId, null, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.map((note) => note.name)).toEqual([
        "First",
        "Second",
      ]);
      const firstDuplicate = response.body?.[0];
      const secondDuplicate = response.body?.[1];
      const notes = await NotesHelper.getBySpaceId(spaceId);
      expect(
        SharedNotesHelper.sortByAfterId(notes).map((note) => note.id),
      ).toEqual([
        firstDuplicate?.id,
        firstId,
        secondDuplicate?.id,
        secondId,
      ]);
    });

    it.each([
      [
        "missing body and query",
        NOTES_ENDPOINTS.DUPLICATE_MANY,
        undefined,
      ],
      [
        "empty array",
        NOTES_ENDPOINTS.DUPLICATE_MANY,
        [],
      ],
      [
        "duplicate ids",
        NOTES_ENDPOINTS.DUPLICATE_MANY,
        [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
      ],
      [
        "invalid id",
        NOTES_ENDPOINTS.DUPLICATE_MANY,
        [
          "invalid-id",
        ],
      ],
      [
        "object body",
        NOTES_ENDPOINTS.DUPLICATE_MANY,
        {
          ids: [
            "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          ],
        },
      ],
      [
        "body combined with duplicate-all",
        NOTES_ENDPOINTS.DUPLICATE_ALL,
        [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
      ],
    ])("rejects %s", async (_name, endpoint, body) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await ApiHelper.fetch(endpoint(spaceId), {
        ...(body === undefined
          ? {}
          : {
              body: JSON.stringify(body),
            }),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expectResult(response.status).toBe(400);
    });

    it.each([
      "false",
      "1",
      "true&duplicateAll=true",
      "true&unexpected=value",
    ])("rejects duplicateAll=%s", async (query) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await ApiHelper.fetch(
        `${NOTES_ENDPOINTS.DUPLICATE_MANY(spaceId)}?duplicateAll=${query}`,
        {
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expectResult(response.status).toBe(400);
    });

    it("fails with invalid space id", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DUPLICATE_ALL("invalid-id"),
        {
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });
  });
});
