/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type {
  NoteItemBase,
  NoteItemDataToUpdate,
} from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(
  NOTE_ITEMS_ENDPOINTS.PATCH(":spaceId", ":noteId", ":noteItemId"),
  () => {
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

    async function createSpaceWithNoteItem(
      overrides?: Parameters<typeof NoteItemsHelper.createBaseData>[1],
      noteOverrides?: Parameters<typeof NotesHelper.createOne>[2],
    ) {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(
        spaceId,
        Cookie,
        noteOverrides,
      );
      const noteItemId = await NoteItemsHelper.createOne(
        spaceId,
        noteId,
        Cookie,
        overrides,
      );

      return {
        noteId,
        noteItemId,
        spaceId,
      };
    }

    describe("id", () => {
      it("should fail with forbidden id property", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe('Unrecognized key: "id"');

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("value", () => {
      it("should update note item", async ({ expect }) => {
        const valueAfter: NoteItemBase["value"] = ApiHelper.generate();

        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            value: valueAfter,
          },
        );

        expect(response.status).toBe(204);

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        NoteItemsHelper.expectToMatch(
          NoteItemsHelper.createBaseData(noteId, {
            value: valueAfter,
          }),
          noteItemAfter,
        );
      });

      it("should fail with non-string value", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            value: 123,
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe("Note item 'value' must be string");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("complete", () => {
      it("should update note item complete", async ({ expect }) => {
        const value = ApiHelper.generate();

        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem(
          {
            value,
          },
          {
            canBeComplete: true,
          },
        );

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            complete: true,
          },
        );

        expect(response.status).toBe(204);

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        NoteItemsHelper.expectToMatch(
          NoteItemsHelper.createBaseData(noteId, {
            complete: true,
            value,
          }),
          noteItemAfter,
        );
      });

      it("should fail with complete: true when note's canBeComplete is false", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            complete: true,
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note item 'complete' can't be true when note's 'canBeComplete' is false",
        );

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail with non-boolean complete", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            complete: "_incorrect",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note item 'complete' must be boolean",
        );

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("noteId", () => {
      it("should fail with forbidden noteId property", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            noteId,
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe('Unrecognized key: "noteId"');

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("createdAt & updatedAt", () => {
      it("should update note item with provided updatedAt and cascade it to the parent note and space", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const updatedAt = "2026-04-26T15:49:30.472Z";
        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            updatedAt,
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(204);

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);
        expect(noteItemAfter.updatedAt).toBe(updatedAt);

        // One timestamp per operation cascades up the hierarchy
        const note = await NotesHelper.getByIdFromDb(noteId);
        const space = await SpacesHelper.getByIdFromDb(spaceId);
        expect(note.updatedAt).toBe(updatedAt);
        expect(space.updatedAt).toBe(updatedAt);
      });

      it("should set updatedAt to current time when not provided and cascade it to the parent note and space", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);
        const noteBefore = await NotesHelper.getByIdFromDb(noteId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(204);

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);
        expect(new Date(noteItemAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteItemBefore.updatedAt).getTime(),
        );

        // The note, space and value share one timestamp per operation
        const note = await NotesHelper.getByIdFromDb(noteId);
        const space = await SpacesHelper.getByIdFromDb(spaceId);
        expect(note.updatedAt).toBe(noteItemAfter.updatedAt);
        expect(space.updatedAt).toBe(noteItemAfter.updatedAt);
        expect(note.updatedAt).not.toBe(noteBefore.updatedAt);
      });

      it("should fail with invalid updatedAt", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            updatedAt: "123",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note item's updatedAt property must be ISO date string",
        );

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail with forbidden createdAt property", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();

        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            createdAt: "2026-04-26T15:49:30.472Z",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe('Unrecognized key: "createdAt"');

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await ApiHelper.fetch(
          NOTE_ITEMS_ENDPOINTS.PATCH(spaceId, noteId, noteItemId),
          {
            body: JSON.stringify({
              value: ApiHelper.generate(),
            }),
            method: "PATCH",
          },
        );

        expect(response.status).toBe(401);
        expect(response.statusMessage).toBe("Unauthorized");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail when space belongs to another user", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const { Cookie: foreignCookie } = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

        const response = await ApiHelper.fetch(
          NOTE_ITEMS_ENDPOINTS.PATCH(spaceId, noteId, noteItemId),
          {
            body: JSON.stringify({
              value: ApiHelper.generate(),
            }),
            headers: {
              Cookie: foreignCookie,
            },
            method: "PATCH",
          },
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Space not found");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail when note belongs to another space", async ({
        expect,
      }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();
        const anotherSpaceId = await SpacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          anotherSpaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Note not found");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail when note item belongs to another note", async ({
        expect,
      }) => {
        const { noteItemId, spaceId } = await createSpaceWithNoteItem();
        const anotherNoteId = await NotesHelper.createOne(spaceId, Cookie);
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          anotherNoteId,
          noteItemId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("NoteItem not found");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });
    });

    describe("combined", () => {
      it("should update note item with all allowed properties", async ({
        expect,
      }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem(
          undefined,
          {
            canBeComplete: true,
          },
        );

        const toUpdate = {
          complete: true,
          value: ApiHelper.generate(),
        } satisfies NoteItemDataToUpdate;

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          toUpdate,
        );

        expect(response.status).toBe(204);

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        NoteItemsHelper.expectToMatch(
          NoteItemsHelper.createBaseData(noteId, toUpdate),
          noteItemAfter,
        );
      });
    });

    describe("other", () => {
      it("should fail without body", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await ApiHelper.fetch(
          NOTE_ITEMS_ENDPOINTS.PATCH(spaceId, noteId, noteItemId),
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

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail with empty body", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {},
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe("No data to update");

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail with unexpected property", async ({ expect }) => {
        const { noteId, noteItemId, spaceId } = await createSpaceWithNoteItem();
        const noteItemBefore = await NoteItemsHelper.getByIdFromDb(noteItemId);

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          noteItemId,
          Cookie,
          {
            unknownProperty: "unknown",
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          'Unrecognized key: "unknownProperty"',
        );

        const noteItemAfter = await NoteItemsHelper.getByIdFromDb(noteItemId);

        expect(noteItemAfter).toStrictEqual(noteItemBefore);
      });

      it("should fail with invalid space id", async ({ expect }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.patch(
          "invalid_id",
          noteId,
          noteItemId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Space's id must be uuid v4 string",
        );
      });

      it("should fail with invalid note id", async ({ expect }) => {
        const { noteItemId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.patch(
          spaceId,
          "invalid_id",
          noteItemId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note's 'id' must be uuid v4 string",
        );
      });

      it("should fail with invalid note item id", async ({ expect }) => {
        const { noteId, spaceId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.patch(
          spaceId,
          noteId,
          "invalid_id",
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(400);
        expect(response.statusMessage).toBe(
          "Note's 'id' must be uuid v4 string",
        );
      });

      it("should fail when space doesn't exist", async ({ expect }) => {
        const { noteId, noteItemId } = await createSpaceWithNoteItem();

        const response = await NoteItemsHelper.patch(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteId,
          noteItemId,
          Cookie,
          {
            value: ApiHelper.generate(),
          },
        );

        expect(response.status).toBe(404);
        expect(response.statusMessage).toBe("Space not found");
      });
    });
  },
);
