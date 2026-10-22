import { beforeAll, describe, expect as expectResult, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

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

  describe("afterId", () => {
    it("places adjacent duplicates immediately before their originals in source order", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstId = await NotesHelper.createOne(workspaceId, Cookie, {
        name: "First",
      });
      const secondId = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: firstId,
        name: "Second",
      });
      const thirdId = await NotesHelper.createOne(workspaceId, Cookie, {
        afterId: secondId,
        name: "Third",
      });

      const response = await NotesHelper.duplicateMany(
        workspaceId,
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

      const notes = await NotesHelper.getByWorkspaceId(workspaceId);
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
    it("creates fresh identities and touches the workspace once", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
        name: "Original",
      });
      const valueId = await NotesValuesHelper.createOne(
        workspaceId,
        noteId,
        Cookie,
        {
          complete: true,
          value: "Completed value",
        },
      );
      const original = await NotesHelper.getByIdFromDb(noteId);
      const originalValue = await NotesValuesHelper.getByIdFromDb(valueId);

      const response = await NotesHelper.duplicateMany(
        workspaceId,
        [
          noteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(201);
      const duplicate = response.body?.[0];
      const duplicateValue = duplicate?.values[0];
      expect(duplicate?.id).not.toBe(original.id);
      expect(duplicate?.createdAt)._toBeISODate();
      expect(duplicate?.createdAt).not.toBe(original.createdAt);
      expect(duplicateValue?.id).not.toBe(originalValue.id);
      expect(duplicateValue?.noteId).toBe(duplicate?.id);
      expect(duplicateValue?.createdAt)._toBeISODate();
      expect(duplicateValue?.createdAt).not.toBe(originalValue.createdAt);

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      expect(workspace.updatedAt).toBe(duplicate?.updatedAt);
      const updatedOriginal = await NotesHelper.getByIdFromDb(noteId);
      expect(updatedOriginal.updatedAt).toBe(duplicate?.updatedAt);
    });

    it("does not touch an empty workspace in duplicate-all mode", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await NotesHelper.duplicateMany(
        workspaceId,
        null,
        Cookie,
      );

      expect(response.status).toBe(201);
      expect(response.body).toEqual([]);
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);
      expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    });
  });

  describe("auth", () => {
    it("fails without auth", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.DUPLICATE_MANY(workspaceId),
        {
          body: JSON.stringify([
            noteId,
          ]),
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect((await NotesHelper.getByWorkspaceId(workspaceId)).length).toBe(1);
    });

    it("hides a workspace owned by another user", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const noteId = await NotesHelper.createOne(workspaceId, Cookie);
      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await NotesHelper.duplicateMany(
        workspaceId,
        [
          noteId,
        ],
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
      expect((await NotesHelper.getByWorkspaceId(workspaceId)).length).toBe(1);
    });

    it("creates nothing when one selected note belongs to another workspace", async ({
      expect,
    }) => {
      const firstWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const secondWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstNoteId = await NotesHelper.createOne(firstWorkspaceId, Cookie);
      const foreignNoteId = await NotesHelper.createOne(
        secondWorkspaceId,
        Cookie,
      );

      const response = await NotesHelper.duplicateMany(
        firstWorkspaceId,
        [
          firstNoteId,
          foreignNoteId,
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");
      expect(
        (await NotesHelper.getByWorkspaceId(firstWorkspaceId)).length,
      ).toBe(1);
      expect(
        (await NotesHelper.getByWorkspaceId(secondWorkspaceId)).length,
      ).toBe(1);
    });
  });

  describe("other", () => {
    it("duplicates selected notes with complete values and preserves unselected notes", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const selectedId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
        name: "Selected",
      });
      const preservedId = await NotesHelper.createOne(workspaceId, Cookie, {
        name: "Preserved",
      });
      await NotesValuesHelper.createOne(workspaceId, selectedId, Cookie, {
        complete: true,
        value: "Selected value",
      });

      const response = await NotesHelper.duplicateMany(
        workspaceId,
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
        values: [
          {
            complete: true,
            type: "text",
            value: "Selected value",
          },
        ],
        workspaceId,
      });
      expect((await NotesHelper.getByIdFromDb(preservedId)).name).toBe(
        "Preserved",
      );
    });

    it("duplicates every note only with explicit duplicate-all", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstId = await NotesHelper.createOne(workspaceId, Cookie, {
        name: "First",
      });
      const secondId = await NotesHelper.createOne(workspaceId, Cookie, {
        name: "Second",
      });

      const response = await NotesHelper.duplicateMany(
        workspaceId,
        null,
        Cookie,
      );

      expect(response.status).toBe(201);
      expect(response.body?.map((note) => note.name)).toEqual([
        "First",
        "Second",
      ]);
      const firstDuplicate = response.body?.[0];
      const secondDuplicate = response.body?.[1];
      const notes = await NotesHelper.getByWorkspaceId(workspaceId);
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
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await ApiHelper.fetch(endpoint(workspaceId), {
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
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await ApiHelper.fetch(
        `${NOTES_ENDPOINTS.DUPLICATE_MANY(workspaceId)}?duplicateAll=${query}`,
        {
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expectResult(response.status).toBe(400);
    });

    it("fails with invalid workspace id", async ({ expect }) => {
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
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });
  });
});
