/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag settings
 */
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

vi.mock("#imports", async () => {
  const { default: isPostgreSQLError } = await import(
    "~~/server/utils/typeGuards/isPostgreSQLError.js"
  );
  return {
    isPostgreSQLError,
    logger: vi.fn(),
    withDbRetry: async (operation: () => Promise<unknown>) => await operation(),
  };
});

import UsersRepository from "~~/server/repositories/users/index.js";

/**
 * Prepare real owned data for account-transaction failure regressions.
 *
 * @return Owner, attached file and the preceding database state
 */
async function __createOwnedGraph() {
  const credentials = {
    username: ApiHelper.generate(),
    password: ApiHelper.generate(),
  };
  const owner = await UsersHelper.register(credentials);
  const spaceId = await SpacesHelper.notes.createOne(
    owner.Cookie,
    owner.user.id,
  );
  const noteId = await NotesHelper.createOne(spaceId, owner.Cookie);
  const published = await NoteFilesHelper.publish(
    owner.Cookie,
    spaceId,
    noteId,
    new Uint8Array([
      1,
    ]),
  );
  return {
    credentials,
    owner,
    published,
    user: await UsersHelper.getByUsernameFromDb(credentials.username),
    space: await SpacesHelper.getByIdFromDb(spaceId),
    note: await NotesHelper.getByIdFromDb(noteId),
    item: await NoteItemsHelper.getByIdFromDb(published.itemId),
    fileState: await FilesHelper.getStateFromDb(published.file.id),
  };
}

/**
 * Verify that a refused transaction preserved the complete ownership graph.
 *
 * @param graph - State captured before the attempted deletion
 */
async function __expectGraphIntact(
  graph: Awaited<ReturnType<typeof __createOwnedGraph>>,
) {
  expect(
    await UsersHelper.getByUsernameFromDb(graph.credentials.username),
  ).toEqual(graph.user);
  expect(await SpacesHelper.getByIdFromDb(graph.space.id)).toEqual(graph.space);
  expect(await NotesHelper.getByIdFromDb(graph.note.id)).toEqual(graph.note);
  expect(await NoteItemsHelper.getByIdFromDb(graph.item.id)).toEqual(
    graph.item,
  );
  expect(await FilesHelper.getStateFromDb(graph.published.file.id)).toEqual(
    graph.fileState,
  );
}

describe(`${USERS_ENDPOINTS.ME.DELETE} (notes spaces)`, () => {
  describe("other", () => {
    it("preserves every owned record when the verified session version is stale", {
      tags: [
        "auth",
        "files",
      ],
    }, async () => {
      const graph = await __createOwnedGraph();
      expect(
        (
          await UsersRepository.deleteAccount(
            graph.user.id,
            graph.user.sessionVersion + 1,
          )
        ).error?.code,
      ).toBe(CustomError.codes.CONFLICT);
      await __expectGraphIntact(graph);
    });

    it("rolls back space cascades when a later user deletion fails", {
      tags: [
        "files",
      ],
    }, async () => {
      const graph = await __createOwnedGraph();
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const foreignSpaceId = await SpacesHelper.notes.createOne(
        foreign.Cookie,
        foreign.user.id,
      );
      const foreignNoteId = await NotesHelper.createOne(
        foreignSpaceId,
        foreign.Cookie,
      );
      const referenceId = FilesHelper.createBaseData().id;
      const now = new Date().toISOString();
      // Bypass application ownership checks solely to force a late FK failure.
      // The surviving foreign reference blocks file deletion after spaces go.
      await db.insert(noteItemsTable).values({
        id: referenceId,
        type: "file",
        value: "",
        complete: false,
        fileId: graph.published.file.id,
        noteId: foreignNoteId,
        createdAt: now,
        updatedAt: now,
      });
      try {
        expect(
          (
            await UsersRepository.deleteAccount(
              graph.user.id,
              graph.user.sessionVersion,
            )
          ).error?.code,
        ).toBe(CustomError.codes.FATAL);
        await __expectGraphIntact(graph);
        expect((await NoteItemsHelper.getByIdFromDb(referenceId)).noteId).toBe(
          foreignNoteId,
        );
      } finally {
        await db
          .delete(noteItemsTable)
          .where(eq(noteItemsTable.id, referenceId));
      }
    });

    it("should cascade the owned notes graph and preserve another user's graph", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);
      const { data: createdSpaces } = await SpacesHelper.create(
        [
          SpacesHelper.notes.createBaseData(registered.user.id, {
            baseSettings: {
              deleteRequiresPassword: true,
              pinned: false,
            },
          }),
        ],
        registered.Cookie,
      );
      const spaceId = createdSpaces.success[0]?.id;
      if (!spaceId) {
        throw new Error("Protected space not created");
      }
      const note = await NotesHelper.create(
        spaceId,
        {
          spaceId,
        },
        registered.Cookie,
      );
      const noteItemId = await NoteItemsHelper.createOne(
        spaceId,
        note.data.id,
        registered.Cookie,
      );
      const foreignCredentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const foreign = await UsersHelper.register(foreignCredentials);
      const foreignSpaceId = await SpacesHelper.notes.createOne(
        foreign.Cookie,
        foreign.user.id,
      );
      const foreignNote = await NotesHelper.create(
        foreignSpaceId,
        {
          spaceId: foreignSpaceId,
        },
        foreign.Cookie,
      );
      const foreignNoteItemId = await NoteItemsHelper.createOne(
        foreignSpaceId,
        foreignNote.data.id,
        foreign.Cookie,
      );

      const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
        body: JSON.stringify(credentials),
        headers: {
          Cookie: registered.Cookie,
        },
        method: "DELETE",
      });

      expect(response.status).toBe(204);
      await SpacesHelper.ensureNotInDb({
        id: spaceId,
      });
      await SpacesNotesSettingsHelper.ensureNotInDb(spaceId);
      await NotesHelper.ensureNotInDb({
        id: note.data.id,
      });
      await NoteItemsHelper.ensureNotInDb({
        id: noteItemId,
      });
      await expect(
        SpacesHelper.getByIdFromDb(foreignSpaceId),
      ).resolves.toBeDefined();
      await expect(
        SpacesNotesSettingsHelper.getBySpaceIdFromDb(foreignSpaceId),
      ).resolves.not.toBeNull();
      await expect(
        NotesHelper.getByIdFromDb(foreignNote.data.id),
      ).resolves.toBeDefined();
      await expect(
        NoteItemsHelper.getByIdFromDb(foreignNoteItemId),
      ).resolves.toBeDefined();
    });
    it("cascades completed, pending and copied file ownership while preserving a foreign original", {
      tags: [
        "files",
      ],
    }, async () => {
      const credentials = {
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      };
      const owner = await UsersHelper.register(credentials);
      const spaceId = await SpacesHelper.notes.createOne(
        owner.Cookie,
        owner.user.id,
      );
      const noteId = await NotesHelper.createOne(spaceId, owner.Cookie);
      const published = await NoteFilesHelper.publish(
        owner.Cookie,
        spaceId,
        noteId,
        new Uint8Array([
          1,
        ]),
      );
      const targetSpaceId = await SpacesHelper.notes.createOne(
        owner.Cookie,
        owner.user.id,
      );
      const targetNoteId = await NotesHelper.createOne(
        targetSpaceId,
        owner.Cookie,
      );
      const copy = await NoteItemsHelper.copy(
        spaceId,
        noteId,
        published.itemId,
        owner.Cookie,
        {
          targetSpaceId,
          targetNoteId,
        },
      );
      expect(copy.status).toBe(201);
      const copiedItem = await NoteItemsHelper.getByIdFromDb(copy.body?.id);
      expect(copiedItem.fileId).toBe(published.file.id);
      const replacement = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(
        owner.Cookie,
        spaceId,
        noteId,
        [
          replacement,
        ],
        {
          itemId: published.itemId,
          fileId: published.file.id,
        },
      );
      const pending = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(owner.Cookie, spaceId, noteId, [
        pending,
      ]);
      await FilesHelper.bind(owner.Cookie, pending.id, new Uint8Array(4));
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const foreignFile = await FilesHelper.publish(
        foreign.Cookie,
        new Uint8Array([
          2,
        ]),
      );
      const deleted = await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
        method: "DELETE",
        headers: {
          Cookie: owner.Cookie,
        },
        body: JSON.stringify(credentials),
      });
      expect(deleted.status).toBe(204);
      await SpacesHelper.ensureNotInDb({
        id: spaceId,
      });
      await SpacesHelper.ensureNotInDb({
        id: targetSpaceId,
      });
      await NoteItemsHelper.ensureNotInDb({
        id: copiedItem.id,
      });
      expect(await FilesHelper.getStateFromDb(published.file.id)).toEqual({
        file: null,
        upload: null,
      });
      expect(await FilesHelper.getStateFromDb(pending.id)).toEqual({
        file: null,
        upload: null,
      });
      expect(await FilesHelper.getStateFromDb(replacement.id)).toEqual({
        file: null,
        upload: null,
      });
      expect(
        await NoteFilesHelper.getByUploadIdFromDb(replacement.id),
      ).toBeNull();
      expect(
        await NoteFilesHelper.getByUploadIdFromDb(published.file.id),
      ).toBeNull();
      expect(await NoteFilesHelper.getByUploadIdFromDb(pending.id)).toBeNull();
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(foreignFile.id), {
            headers: {
              Cookie: foreign.Cookie,
            },
          })
        ).status,
      ).toBe(200);
    });
  });
});
