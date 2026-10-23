import { beforeAll, describe, it } from "vitest";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.DUPLICATE(":spaceId", ":noteId", ":noteValueId"),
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

    async function createSpaceWithNoteValue(
      overrides?: Parameters<typeof NotesValuesHelper.createBaseData>[1],
    ) {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const noteId = await NotesHelper.createOne(spaceId, Cookie);
      const noteValueId = await NotesValuesHelper.createOne(
        spaceId,
        noteId,
        Cookie,
        overrides,
      );

      return {
        noteId,
        noteValueId,
        spaceId,
      };
    }

    describe("createdAt & updatedAt", () => {
      it("should create the duplicate with fresh server-generated timestamps", async ({
        expect,
      }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();

        const original = await NotesValuesHelper.getByIdFromDb(noteValueId);

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);
        expect(response.body?.createdAt)._toBeISODate();
        expect(response.body?.updatedAt).toBe(response.body?.createdAt);
        expect(response.body?.createdAt).not.toBe(original.createdAt);
        expect(response.body?.id).not.toBe(original.id);
      });

      it("should cascade updatedAt to the parent note and space", async ({
        expect,
      }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();

        const noteBefore = await NotesHelper.getByIdFromDb(noteId);
        const spaceBefore = await SpacesHelper.getByIdFromDb(spaceId);

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // The note and space share one timestamp per operation — the
        // created duplicate's `updatedAt`
        const noteAfter = await NotesHelper.getByIdFromDb(noteId);
        const spaceAfter = await SpacesHelper.getByIdFromDb(spaceId);
        expect(noteAfter.updatedAt).toBe(response.body?.updatedAt);
        expect(spaceAfter.updatedAt).toBe(response.body?.updatedAt);
        expect(new Date(noteAfter.updatedAt).getTime()).toBeGreaterThan(
          new Date(noteBefore.updatedAt).getTime(),
        );
        expect(spaceAfter.updatedAt).not.toBe(spaceBefore.updatedAt);
      });
    });

    describe("auth", () => {
      it("should fail without auth", async ({ expect }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();
        const valuesBefore = await NotesValuesHelper.getByNoteId(noteId);

        const response = await ApiHelper.fetch(
          NOTES_VALUES_ENDPOINTS.DUPLICATE(spaceId, noteId, noteValueId),
          {
            method: "POST",
          },
        );

        expect(response.status).toBe(401);
        expect(response.statusText).toBe("Unauthorized");

        const valuesAfter = await NotesValuesHelper.getByNoteId(noteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });

      it("should fail when space belongs to another user", async ({
        expect,
      }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();
        const valuesBefore = await NotesValuesHelper.getByNoteId(noteId);

        const { Cookie: foreignCookie } = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          noteValueId,
          foreignCookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Space not found");

        const valuesAfter = await NotesValuesHelper.getByNoteId(noteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });

      it("should fail when note belongs to another space", async ({
        expect,
      }) => {
        const { noteId, noteValueId } = await createSpaceWithNoteValue();
        const anotherSpaceId = await SpacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const valuesBefore = await NotesValuesHelper.getByNoteId(noteId);

        const response = await NotesValuesHelper.duplicate(
          anotherSpaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");

        const valuesAfter = await NotesValuesHelper.getByNoteId(noteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });

      it("should fail when note value belongs to another note", async ({
        expect,
      }) => {
        const { noteValueId, spaceId } = await createSpaceWithNoteValue();
        const anotherNoteId = await NotesHelper.createOne(spaceId, Cookie);
        const valuesBefore = await NotesValuesHelper.getByNoteId(anotherNoteId);

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          anotherNoteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");

        const valuesAfter = await NotesValuesHelper.getByNoteId(anotherNoteId);
        expect(valuesAfter.length).toBe(valuesBefore.length);
      });
    });

    describe("other", () => {
      it("should duplicate note value as a full copy in the same note", async ({
        expect,
      }) => {
        const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
        const noteId = await NotesHelper.createOne(spaceId, Cookie, {
          canBeComplete: true,
        });
        const noteValueId = await NotesValuesHelper.createOne(
          spaceId,
          noteId,
          Cookie,
          {
            complete: true,
            value: "Value to duplicate",
          },
        );

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // The duplicate fully repeats the original's content in the same
        // note, but gets a fresh identity
        expect(response.body?.complete).toBe(true);
        expect(response.body?.id)._toBeUUIDv4();
        expect(response.body?.id).not.toBe(noteValueId);
        expect(response.body?.noteId).toBe(noteId);
        expect(response.body?.type).toBe("text");
        expect(response.body?.value).toBe("Value to duplicate");

        // The response body matches the stored duplicate
        const duplicateFromDb = await NotesValuesHelper.getByIdFromDb(
          response.body?.id,
        );
        expect(duplicateFromDb).toStrictEqual(response.body);

        // The original stays untouched
        const originalFromDb =
          await NotesValuesHelper.getByIdFromDb(noteValueId);
        expect(originalFromDb.value).toBe("Value to duplicate");
        expect(originalFromDb.complete).toBe(true);
      });

      it("should place the duplicate last in the note's display order", async ({
        expect,
      }) => {
        const { noteId, noteValueId, spaceId } =
          await createSpaceWithNoteValue();
        await NotesValuesHelper.createOne(spaceId, noteId, Cookie);

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(201);

        // Values are displayed in ascending `createdAt` order — the
        // duplicate gets the greatest `createdAt`, so it goes last
        const values = await NotesValuesHelper.getByNoteId(noteId);
        expect(values.length).toBe(3);
        const duplicate = values.find((v) => v.id === response.body?.id);
        expect(duplicate).toBeDefined();
        for (const value of values) {
          expect(
            Date.parse(duplicate?.createdAt ?? "") >=
              Date.parse(value.createdAt),
          ).toBe(true);
        }
      });

      it("should fail with invalid space id", async ({ expect }) => {
        const { noteId, noteValueId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          "invalid_id",
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Space's id must be uuid v4 string");
      });

      it("should fail with invalid note id", async ({ expect }) => {
        const { noteValueId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          "invalid_id",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail with invalid note value id", async ({ expect }) => {
        const { noteId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          "invalid_id",
          Cookie,
        );

        expect(response.status).toBe(400);
        expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
      });

      it("should fail when space doesn't exist", async ({ expect }) => {
        const { noteId, noteValueId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteId,
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Space not found");
      });

      it("should fail when note doesn't exist", async ({ expect }) => {
        const { noteValueId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          noteValueId,
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Note not found");
      });

      it("should fail when note value doesn't exist", async ({ expect }) => {
        const { noteId, spaceId } = await createSpaceWithNoteValue();

        const response = await NotesValuesHelper.duplicate(
          spaceId,
          noteId,
          "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          Cookie,
        );

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("NoteValue not found");
      });
    });
  },
);
