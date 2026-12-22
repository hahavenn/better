/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectPalette, it } from "vitest";

import type {
  NoteBase,
  NoteDataToCreate,
  NoteDataToUpdate,
} from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";
import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/spaces/values/notes/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.PATCH.name, () => {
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
    overrides?: Partial<Omit<NoteDataToCreate, "spaceId">>,
  ) {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const { data } = await NotesHelper.create(
      spaceId,
      {
        ...overrides,
        spaceId,
      },
      Cookie,
    );

    return data;
  }

  describe("id", () => {
    it("should fail with forbidden id property", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "id"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("name", () => {
    it("should update note name", async ({ expect }) => {
      const nameAfter: NoteBase["name"] = ApiHelper.generate();

      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          name: nameAfter,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.spaceId, {
          name: nameAfter,
        }),
        noteAfter,
      );
    });

    it("should update note name to null", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          name: null,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.spaceId, {
          name: null,
        }),
        noteAfter,
      );
    });

    it("should fail with non-string name", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          name: 1,
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Note name must be string");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with name longer than max", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          name: "n".repeat(MAX_NOTE_NAME_LENGTH + 1),
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("canBeComplete", () => {
    it("should update note canBeComplete", async ({ expect }) => {
      const name = ApiHelper.generate();
      const noteBefore = await createSpaceWithNote({
        name,
      });

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          canBeComplete: true,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.spaceId, {
          canBeComplete: true,
          name,
        }),
        noteAfter,
      );
    });

    it("should reset complete of note's items when canBeComplete is updated to false", async ({
      expect,
    }) => {
      const noteBefore = await createSpaceWithNote({
        canBeComplete: true,
        items: [
          {
            ...NoteItemsHelper.createBaseData(null, {
              complete: true,
            }),
            noteId: null,
          },
          {
            ...NoteItemsHelper.createBaseData(null, {
              complete: false,
            }),
            noteId: null,
          },
        ],
      });

      const itemsBefore = await NoteItemsHelper.getByNoteId(noteBefore.id);
      expect(itemsBefore.length).toBe(2);

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          canBeComplete: false,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);
      expect(noteAfter.canBeComplete).toBe(false);

      // All the note's items lose their complete state within the same
      // operation (their updatedAt is set to the note's new timestamp)
      const itemsAfter = await NoteItemsHelper.getByNoteId(noteBefore.id);
      for (const item of itemsAfter) {
        expect(item.complete).toBe(false);
        expect(item.updatedAt).toBe(noteAfter.updatedAt);
      }
    });

    it("should fail with non-boolean canBeComplete", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          canBeComplete: "_incorrect",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Note 'canBeComplete' must be boolean",
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("items", () => {
    it("should fail with forbidden values property", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          items: [],
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "items"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("spaceId", () => {
    it("should fail with forbidden spaceId property", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          spaceId: noteBefore.spaceId,
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "spaceId"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("palette", () => {
    it.each([
      null,
      "neutral",
      "forest",
    ] as const)(
      "updates the palette to %s and touches its parent",
      async (palette) => {
        const before = await createSpaceWithNote({
          palette: "red",
        });
        const response = await NotesHelper.patch(
          before.spaceId,
          before.id,
          Cookie,
          {
            palette,
          },
        );
        expectPalette(response.status).toBe(204);
        const after = await NotesHelper.getByIdFromDb(before.id);
        expectPalette(after.palette).toBe(palette);
        expectPalette(after.name).toBe(before.name);
        expectPalette(after.createdAt).toBe(before.createdAt);
        expectPalette(
          (await SpacesHelper.getByIdFromDb(before.spaceId)).updatedAt,
        ).toBe(after.updatedAt);
      },
    );

    it("preserves an own palette when PATCH omits the field", async () => {
      const before = await createSpaceWithNote({
        palette: "forest",
      });
      expectPalette(
        (
          await NotesHelper.patch(before.spaceId, before.id, Cookie, {
            name: "Renamed",
          })
        ).status,
      ).toBe(204);
      expectPalette((await NotesHelper.getByIdFromDb(before.id)).palette).toBe(
        "forest",
      );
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
      "rejects unsupported palette %j without changing the note",
      async ({ palette }) => {
        const before = await createSpaceWithNote({
          palette: "forest",
        });
        const response = await ApiHelper.fetch(
          NOTES_ENDPOINTS.PATCH(before.spaceId, before.id),
          {
            method: "PATCH",
            headers: {
              Cookie,
            },
            body: JSON.stringify({
              palette,
            }),
          },
        );
        expectPalette(response.status).toBe(400);
        expectPalette(await NotesHelper.getByIdFromDb(before.id)).toEqual(
          before,
        );
      },
    );
  });

  describe("afterId", () => {
    it("should update note afterId", async ({ expect }) => {
      const name = ApiHelper.generate();

      const noteBefore = await createSpaceWithNote({
        name,
      });
      const { data: otherNote } = await NotesHelper.create(
        noteBefore.spaceId,
        {
          spaceId: noteBefore.spaceId,
        },
        Cookie,
      );

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: otherNote.id,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.spaceId, {
          afterId: otherNote.id,
          name,
        }),
        noteAfter,
      );
    });

    it("should update note afterId to null", async ({ expect }) => {
      const name = ApiHelper.generate();

      const otherNote = await createSpaceWithNote();
      const { data: noteBefore } = await NotesHelper.create(
        otherNote.spaceId,
        {
          afterId: otherNote.id,
          name,
          spaceId: otherNote.spaceId,
        },
        Cookie,
      );

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: null,
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(otherNote.spaceId, {
          name,
        }),
        noteAfter,
      );
    });

    it("should fail with invalid afterId", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: "1",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Note's 'id' must be uuid v4 string");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when afterId equals noteId", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          afterId: noteBefore.id,
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Note's after id can't be same as noteId itself",
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should set note updatedAt to current time when not provided and cascade it to space", async ({
      expect,
    }) => {
      const noteBefore = await createSpaceWithNote();

      const spaceBefore = await SpacesHelper.getByIdFromDb(noteBefore.spaceId);

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);
      expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
        new Date(noteBefore.updatedAt).getTime(),
      );

      // The note and its space share one timestamp per operation
      const spaceAfter = await SpacesHelper.getByIdFromDb(noteBefore.spaceId);
      expect(spaceAfter.updatedAt).toBe(noteAfter.updatedAt);
      expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
    });

    it("should fail with invalid updatedAt", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          updatedAt: "123",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Note's updatedAt property must be ISO date string",
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with forbidden createdAt property", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          createdAt: "2026-04-26T15:49:30.472Z",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe('Unrecognized key: "createdAt"');

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.PATCH(noteBefore.spaceId, noteBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Unauthorized");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when space belongs to another user", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.PATCH(noteBefore.spaceId, noteBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          headers: {
            Cookie: foreignCookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail when note belongs to another space", async ({ expect }) => {
      const spaceId_1 = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        spaceId_1,
        noteBefore.id,
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });
  });

  describe("combined", () => {
    it("should update note with all allowed properties", async ({ expect }) => {
      const name = ApiHelper.generate();

      const noteBefore = await createSpaceWithNote({
        name,
      });
      const { data: otherNote } = await NotesHelper.create(
        noteBefore.spaceId,
        {
          spaceId: noteBefore.spaceId,
        },
        Cookie,
      );

      const toUpdate = {
        afterId: otherNote.id,
        canBeComplete: true,
        name: ApiHelper.generate(),
        updatedAt: "2026-04-26T15:49:30.472Z",
      } satisfies NoteDataToUpdate;

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        toUpdate,
      );

      expect(response.status).toBe(204);

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      NotesHelper.expectToMatch(
        NotesHelper.createBaseData(noteBefore.spaceId, toUpdate),
        noteAfter,
      );

      // The same timestamp cascades up to the parent space
      const spaceAfter = await SpacesHelper.getByIdFromDb(noteBefore.spaceId);
      expect(spaceAfter.updatedAt).toBe(toUpdate.updatedAt);
    });
  });

  describe("other", () => {
    it("should fail without body", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.PATCH(noteBefore.spaceId, noteBefore.id),
        {
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Invalid input: expected object, received undefined",
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with empty body", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {},
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("No data to update");

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with unexpected property", async ({ expect }) => {
      const noteBefore = await createSpaceWithNote();

      const response = await NotesHelper.patch(
        noteBefore.spaceId,
        noteBefore.id,
        Cookie,
        {
          unknownProperty: "unknown",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        'Unrecognized key: "unknownProperty"',
      );

      const noteAfter = await NotesHelper.getByIdFromDb(noteBefore.id);

      expect(noteAfter).toStrictEqual(noteBefore);
    });

    it("should fail with invalid space id", async ({ expect }) => {
      const response = await NotesHelper.patch(
        "invalid_id",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space's id must be uuid v4 string");
    });

    it("should fail when space doesn't exist", async ({ expect }) => {
      const response = await NotesHelper.patch(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.patch(spaceId, "invalid_id", Cookie, {
        name: ApiHelper.generate(),
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.patch(
        spaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
        {
          name: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Note not found");
    });
  });
});
