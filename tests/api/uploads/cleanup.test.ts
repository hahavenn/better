/**
 * Tests for files.
 *
 * @module-tag files
 */
import { stat, utimes, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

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

describe("file resource reconciliation", () => {
  it("expires inactive uploads, retains independent originals and collects managed originals only after their last reference", async () => {
    const { Cookie, user } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    });
    const expired = FilesHelper.createBaseData();
    await FilesHelper.reserve(Cookie, [
      expired,
    ]);
    await FilesHelper.bind(Cookie, expired.id, new Uint8Array(4));
    const old = new Date(Date.now() - 8 * 86_400_000).toISOString();
    await db
      .update(fileUploadsTable)
      .set({
        updatedAt: old,
      })
      .where(eq(fileUploadsTable.id, expired.id));
    expect(
      (
        await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(expired.id), {
          method: "HEAD",
          headers: {
            Cookie,
          },
        })
      ).status,
    ).toBe(410);
    const independent = await FilesHelper.publish(
      Cookie,
      new Uint8Array([
        1,
      ]),
    );
    const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    const noteId = await NotesHelper.createOne(spaceId, Cookie);
    const managed = await NoteFilesHelper.publish(
      Cookie,
      spaceId,
      noteId,
      new Uint8Array([
        2,
      ]),
    );
    const copy = await NoteItemsHelper.duplicate(
      spaceId,
      noteId,
      managed.itemId,
      Cookie,
    );
    expect(copy.status).toBe(201);
    await expect(
      db.delete(filesTable).where(eq(filesTable.id, managed.file.id)),
    ).rejects.toMatchObject({
      cause: {
        code: "23503",
      },
    });
    expect((await FilesHelper.getStateFromDb(managed.file.id)).file?.id).toBe(
      managed.file.id,
    );
    await db
      .update(filesTable)
      .set({
        updatedAt: old,
      })
      .where(eq(filesTable.id, managed.file.id));
    await NoteItemsHelper.delete(spaceId, noteId, managed.itemId, Cookie);
    expect(await FilesService.cleanup()).toEqual({
      data: null,
    });
    expect(await FilesHelper.getStateFromDb(expired.id)).toEqual({
      file: null,
      upload: null,
    });
    expect((await FilesHelper.getStateFromDb(independent.id)).file?.id).toBe(
      independent.id,
    );
    expect((await FilesHelper.getStateFromDb(managed.file.id)).file?.id).toBe(
      managed.file.id,
    );
    await NoteItemsHelper.delete(spaceId, noteId, copy.body?.id ?? "", Cookie);
    expect(await FilesService.cleanup()).toEqual({
      data: null,
    });
    expect(await FilesHelper.getStateFromDb(managed.file.id)).toEqual({
      file: null,
      upload: null,
    });
    await expect(
      stat(resolve("storage/test/files", managed.file.id)),
    ).rejects.toMatchObject({
      code: "ENOENT",
    });
    await expect(
      stat(resolve("storage/test/files", expired.id)),
    ).rejects.toMatchObject({
      code: "ENOENT",
    });
    const orphanId = FilesHelper.createBaseData().id;
    const orphanPath = resolve("storage/test/files", orphanId);
    await writeFile(
      orphanPath,
      new Uint8Array([
        3,
      ]),
    );
    await utimes(orphanPath, new Date(old), new Date(old));
    await utimes(
      resolve("storage/test/files", independent.id),
      new Date(old),
      new Date(old),
    );
    expect(await FilesService.cleanup()).toEqual({
      data: null,
    });
    await expect(stat(orphanPath)).rejects.toMatchObject({
      code: "ENOENT",
    });
    expect(
      (await stat(resolve("storage/test/files", independent.id))).size,
    ).toBe(1);
  });
});
