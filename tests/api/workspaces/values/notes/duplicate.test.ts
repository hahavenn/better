import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(NOTES_ENDPOINTS.DUPLICATE(":workspaceId", ":noteId"), () => {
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

  async function createWorkspaceWithNote(
    noteData?: Parameters<typeof NotesHelper.createOne>[2],
  ) {
    const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const noteId = await NotesHelper.createOne(workspaceId, Cookie, noteData);

    return {
      noteId,
      workspaceId,
    };
  }

  describe("afterId", () => {
    it("should place the duplicate right before the original when the original is the list head", async ({
      expect,
    }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNote();
      const secondNoteId = await NotesHelper.createOne(workspaceId, Cookie);

      const response = await NotesHelper.duplicate(workspaceId, noteId, Cookie);

      expect(response.status).toBe(201);

      // The copy takes the original's place in the chain (becomes the head),
      // the original is re-linked to follow the copy
      const original = await NotesHelper.getByIdFromDb(noteId);
      const duplicate = await NotesHelper.getByIdFromDb(response.body?.id);
      expect(duplicate.afterId).toBeNull();
      expect(original.afterId).toBe(duplicate.id);

      // The rest of the list keeps its order. The second note was created
      // before the duplicate and is a head too (afterId: null) — heads keep
      // their arrival order, so it stays first
      const notes = await NotesHelper.getByWorkspaceId(workspaceId);
      const sortedIds = SharedNotesHelper.sortByAfterId(notes).map((n) => n.id);
      expect(sortedIds).toEqual([
        secondNoteId,
        duplicate.id,
        noteId,
      ]);
    });

    it("should place the duplicate right before the original in the middle of a chain", async ({
      expect,
    }) => {
      const { noteId: note_1Id, workspaceId } = await createWorkspaceWithNote();
      const note_2Id = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: note_1Id,
      });
      const note_3Id = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: note_2Id,
      });

      const response = await NotesHelper.duplicate(
        workspaceId,
        note_2Id,
        Cookie,
      );

      expect(response.status).toBe(201);

      // The copy is inserted between note_1 and the original, the rest of
      // the chain keeps its links
      const duplicate = await NotesHelper.getByIdFromDb(response.body?.id);
      const note_1 = await NotesHelper.getByIdFromDb(note_1Id);
      const note_2 = await NotesHelper.getByIdFromDb(note_2Id);
      const note_3 = await NotesHelper.getByIdFromDb(note_3Id);
      expect(duplicate.afterId).toBe(note_1Id);
      expect(note_2.afterId).toBe(duplicate.id);
      expect(note_1.afterId).toBeNull();
      expect(note_3.afterId).toBe(note_2Id);

      const notes = await NotesHelper.getByWorkspaceId(workspaceId);
      const sortedIds = SharedNotesHelper.sortByAfterId(notes).map((n) => n.id);
      expect(sortedIds).toEqual([
        note_1Id,
        duplicate.id,
        note_2Id,
        note_3Id,
      ]);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create the duplicate and its values with fresh server-generated timestamps", async ({
      expect,
    }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNote();
      const noteValueId = await NotesValuesHelper.createOne(
        workspaceId,
        noteId,
        Cookie,
      );
      const original = await NotesHelper.getByIdFromDb(noteId);
      const originalValue = await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await NotesHelper.duplicate(workspaceId, noteId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.createdAt)._toBeISODate();
      expect(response.body?.updatedAt).toBe(response.body?.createdAt);
      expect(response.body?.createdAt).not.toBe(original.createdAt);

      const duplicateValue = response.body?.values[0];
      expect(duplicateValue?.createdAt)._toBeISODate();
      expect(duplicateValue?.updatedAt).toBe(duplicateValue?.createdAt);
      expect(duplicateValue?.createdAt).not.toBe(originalValue.createdAt);
    });

    it("should cascade updatedAt to the parent workspace", async ({
      expect,
    }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNote();
      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await NotesHelper.duplicate(workspaceId, noteId, Cookie);

      expect(response.status).toBe(201);

      // The workspace shares one timestamp per operation — the created
      // duplicate's `updatedAt`
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);
      expect(workspaceAfter.updatedAt).toBe(response.body?.updatedAt);
      expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNote();
      const notesBefore = await NotesHelper.getByWorkspaceId(workspaceId);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DUPLICATE(workspaceId, noteId),
        {
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const notesAfter = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesAfter.length).toBe(notesBefore.length);
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNote();
      const notesBefore = await NotesHelper.getByWorkspaceId(workspaceId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.duplicate(
        workspaceId,
        noteId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const notesAfter = await NotesHelper.getByWorkspaceId(workspaceId);
      expect(notesAfter.length).toBe(notesBefore.length);
    });

    it("should fail when note belongs to another workspace", async ({
      expect,
    }) => {
      const { noteId } = await createWorkspaceWithNote();
      const anotherWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const notesBefore =
        await NotesHelper.getByWorkspaceId(anotherWorkspaceId);

      const response = await NotesHelper.duplicate(
        anotherWorkspaceId,
        noteId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");

      const notesAfter = await NotesHelper.getByWorkspaceId(anotherWorkspaceId);
      expect(notesAfter.length).toBe(notesBefore.length);
    });
  });

  describe("other", () => {
    it("should duplicate note as a full copy in the same workspace", async ({
      expect,
    }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNote({
        canBeComplete: true,
        name: "Note to duplicate",
      });
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        complete: true,
        value: "Value 1",
      });
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        complete: false,
        value: "Value 2",
      });

      const response = await NotesHelper.duplicate(workspaceId, noteId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The copy fully repeats the original's content with fresh identity
      expect(response.body.afterId).toBeNull();
      expect(response.body.canBeComplete).toBe(true);
      expect(response.body.name).toBe("Note to duplicate");
      expect(response.body.workspaceId).toBe(workspaceId);
      expect(response.body.values.length).toBe(2);

      const duplicateValue_1 = response.body.values[0];
      const duplicateValue_2 = response.body.values[1];
      expect(duplicateValue_1?.complete).toBe(true);
      expect(duplicateValue_1?.value).toBe("Value 1");
      expect(duplicateValue_1?.noteId).toBe(response.body.id);
      expect(duplicateValue_2?.complete).toBe(false);
      expect(duplicateValue_2?.value).toBe("Value 2");
      expect(duplicateValue_2?.noteId).toBe(response.body.id);

      // The response body matches the stored duplicate
      const duplicateFromDb = await NotesHelper.getByIdFromDb(response.body.id);
      expect(duplicateFromDb.id).toBe(response.body.id);
      expect(duplicateFromDb.name).toBe(response.body.name);
      expect(duplicateFromDb.canBeComplete).toBe(response.body.canBeComplete);
      expect(duplicateFromDb.workspaceId).toBe(response.body.workspaceId);

      const duplicateValuesFromDb = await NotesValuesHelper.getByNoteId(
        response.body.id,
      );
      expect(duplicateValuesFromDb.length).toBe(2);
      expect(duplicateValuesFromDb[0]?.value).toBe("Value 1");
      expect(duplicateValuesFromDb[0]?.complete).toBe(true);
      expect(duplicateValuesFromDb[1]?.value).toBe("Value 2");
      expect(duplicateValuesFromDb[1]?.complete).toBe(false);

      // The original keeps its content and values
      const originalFromDb = await NotesHelper.getByIdFromDb(noteId);
      expect(originalFromDb.name).toBe("Note to duplicate");
      expect(originalFromDb.canBeComplete).toBe(true);
      const originalValuesFromDb = await NotesValuesHelper.getByNoteId(noteId);
      expect(originalValuesFromDb.length).toBe(2);
      expect(originalValuesFromDb[0]?.value).toBe("Value 1");
      expect(originalValuesFromDb[1]?.value).toBe("Value 2");
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const { noteId } = await createWorkspaceWithNote();

      const response = await NotesHelper.duplicate(
        "invalid_id",
        noteId,
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithNote();

      const response = await NotesHelper.duplicate(
        workspaceId,
        "invalid_id",
        Cookie,
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const { noteId } = await createWorkspaceWithNote();

      const response = await NotesHelper.duplicate(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        noteId,
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });

    it("should fail when note doesn't exist", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithNote();

      const response = await NotesHelper.duplicate(
        workspaceId,
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
    });
  });
});
