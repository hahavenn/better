import { beforeAll, describe, it } from "vitest";

import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(`${WORKSPACES_ENDPOINTS.DUPLICATE(":workspaceId")} (notes)`, () => {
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

  async function createWorkspaceWithNotes(
    workspaceData?: Partial<WorkspaceDataToCreate>,
  ) {
    const { data } = await WorkspacesHelper.create(
      [
        WorkspacesHelper.createBaseData(userId, workspaceData),
      ],
      Cookie,
    );

    const workspaceId = data.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

    // Two notes with two values each, chained via afterId in creation order
    const noteIds: string[] = [];
    for (let i = 1; i <= 2; i++) {
      // biome-ignore lint/performance/noAwaitInLoops: notes must be created strictly sequentially to keep their afterId chain in creation order
      const noteId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
        name: `Note ${i}`,
      });
      // biome-ignore lint/performance/noAwaitInLoops: values must be created strictly sequentially to keep their creation order
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        complete: true,
        value: "Value 1",
      });
      // biome-ignore lint/performance/noAwaitInLoops: values must be created strictly sequentially to keep their creation order
      await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
        complete: false,
        value: "Value 2",
      });

      noteIds.push(noteId);
    }

    return {
      noteIds,
      workspaceId,
    };
  }

  describe("type", () => {
    it("should copy the notes type to the duplicate", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithNotes();

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.type).toBe("notes");
    });
  });

  describe("settings", () => {
    it("should copy the notes settings to the duplicate", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithNotes({
        settings: WorkspacesNotesSettingsHelper.createBaseData({
          progressBar: true,
        }),
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      const duplicateSettings =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(
          response.body.id,
        );
      WorkspacesNotesSettingsHelper.expectToMatch(
        WorkspacesNotesSettingsHelper.createBaseData({
          progressBar: true,
        }),
        duplicateSettings,
      );
    });
  });

  describe("values", () => {
    it("should copy all notes in the same display order", async ({
      expect,
    }) => {
      const { noteIds, workspaceId } = await createWorkspaceWithNotes();

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The copy gets fresh ids and a relinked afterId chain in the same
      // display order: one head, each next note follows the previous one
      const duplicateNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getByWorkspaceId(response.body.id),
      );
      expect(duplicateNotes.length).toBe(2);
      expect(duplicateNotes.map((n) => n.name)).toEqual([
        "Note 1",
        "Note 2",
      ]);

      const duplicateNote_1 = duplicateNotes[0];
      const duplicateNote_2 = duplicateNotes[1];
      if (!(duplicateNote_1 && duplicateNote_2)) {
        throw new Error("Duplicate notes not created");
      }
      expect(duplicateNote_1.afterId).toBeNull();
      expect(duplicateNote_2.afterId).toBe(duplicateNote_1.id);

      // The copy's notes ids differ from the original's ones
      expect(duplicateNote_1.id).not.toBe(noteIds[0]);
      expect(duplicateNote_2.id).not.toBe(noteIds[1]);

      // The original keeps its notes untouched
      const originalNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getByWorkspaceId(workspaceId),
      );
      expect(originalNotes.map((n) => n.name)).toEqual([
        "Note 1",
        "Note 2",
      ]);
      expect(originalNotes[0]?.id).toBe(noteIds[0]);
      expect(originalNotes[1]?.id).toBe(noteIds[1]);
    });

    it("should copy the notes' values with their complete states", async ({
      expect,
    }) => {
      const { noteIds, workspaceId } = await createWorkspaceWithNotes();

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The copy's notes repeat the original's values (content, order and
      // `complete` states), but are linked to the copy's notes
      const duplicateNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getByWorkspaceId(response.body.id),
      );
      const duplicateNote_1 = duplicateNotes[0];
      const duplicateNote_2 = duplicateNotes[1];
      if (!(duplicateNote_1 && duplicateNote_2)) {
        throw new Error("Duplicate notes not created");
      }

      const duplicateNote_1Values = await NotesValuesHelper.getByNoteId(
        duplicateNote_1.id,
      );
      expect(duplicateNote_1Values.length).toBe(2);
      expect(duplicateNote_1Values[0]?.value).toBe("Value 1");
      expect(duplicateNote_1Values[0]?.complete).toBe(true);
      expect(duplicateNote_1Values[0]?.noteId).toBe(duplicateNote_1.id);
      expect(duplicateNote_1Values[1]?.value).toBe("Value 2");
      expect(duplicateNote_1Values[1]?.complete).toBe(false);

      const duplicateNote_2Values = await NotesValuesHelper.getByNoteId(
        duplicateNote_2.id,
      );
      expect(duplicateNote_2Values.length).toBe(2);
      expect(duplicateNote_2Values[0]?.value).toBe("Value 1");
      expect(duplicateNote_2Values[1]?.value).toBe("Value 2");

      // The original keeps its values untouched
      const originalNote_1Id = noteIds[0];
      if (!originalNote_1Id) {
        throw new Error("Original note not created");
      }
      const originalNote_1Values =
        await NotesValuesHelper.getByNoteId(originalNote_1Id);
      expect(originalNote_1Values.length).toBe(2);
      expect(originalNote_1Values[0]?.value).toBe("Value 1");
      expect(originalNote_1Values[1]?.value).toBe("Value 2");
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create the duplicate's notes with fresh server-generated timestamps", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithNotes();

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      const duplicateNotes = await NotesHelper.getByWorkspaceId(
        response.body.id,
      );
      const originalNotes = await NotesHelper.getByWorkspaceId(workspaceId);
      for (const note of duplicateNotes) {
        const originalNote = originalNotes.find((n) => n.name === note.name);
        expect(note.createdAt).not.toBe(originalNote?.createdAt);
        expect(note.updatedAt).toBe(note.createdAt);
      }
    });
  });

  describe("combined", () => {
    it("should duplicate with all notes properties copied at once", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithNotes({
        settings: WorkspacesNotesSettingsHelper.createBaseData({
          deleteWithoutConfirm: true,
        }),
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      expect(response.body.type).toBe("notes");

      const duplicateSettings =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(
          response.body.id,
        );
      expect(duplicateSettings?.deleteWithoutConfirm).toBe(true);

      const duplicateNotes = SharedNotesHelper.sortByAfterId(
        await NotesHelper.getByWorkspaceId(response.body.id),
      );
      expect(duplicateNotes.map((n) => n.name)).toEqual([
        "Note 1",
        "Note 2",
      ]);
    });
  });
});
