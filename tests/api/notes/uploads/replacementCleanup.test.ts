/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { filesTable } from "~~/server/db/schemas/files.js";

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

import FilesService from "~~/server/services/files/index.js";

describe("replacement original reconciliation", () => {
  it("collects an unreferenced previous original while retaining the current item and idempotent result", async () => {
    const { Cookie, user } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    });
    const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    const noteId = await NotesHelper.createOne(spaceId, Cookie);
    const original = await NoteFilesHelper.publish(
      Cookie,
      spaceId,
      noteId,
      new Uint8Array([
        1,
      ]),
    );
    const replacement = await NoteFilesHelper.publish(
      Cookie,
      spaceId,
      noteId,
      new Uint8Array([
        2,
      ]),
      {},
      {
        itemId: original.itemId,
        fileId: original.file.id,
      },
    );
    const old = new Date(Date.now() - 120_000).toISOString();
    await db
      .update(filesTable)
      .set({
        updatedAt: old,
      })
      .where(eq(filesTable.id, original.file.id));
    expect(await FilesService.cleanup()).toEqual({
      data: null,
    });
    expect(await FilesHelper.getStateFromDb(original.file.id)).toEqual({
      file: null,
      upload: null,
    });
    expect((await NoteItemsHelper.getByIdFromDb(original.itemId)).fileId).toBe(
      replacement.file.id,
    );
    expect(
      await NoteFilesHelper.getByUploadIdFromDb(replacement.file.id),
    ).toMatchObject({
      replaceItemId: original.itemId,
      expectedFileId: original.file.id,
      itemId: original.itemId,
    });
    expect(
      (
        await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.FINISH(replacement.file.id), {
          method: "POST",
          headers: {
            Cookie,
          },
        })
      ).status,
    ).toBe(200);
  });
});
