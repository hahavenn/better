/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

/**
 * Create an owned attachment and capture its replacement identity.
 *
 * @return Authenticated graph and original item identity
 */
async function __graph() {
  const owner = await UsersHelper.register({
    username: ApiHelper.generate(),
    password: ApiHelper.generate(),
  });
  const spaceId = await SpacesHelper.notes.createOne(
    owner.Cookie,
    owner.user.id,
  );
  const noteId = await NotesHelper.createOne(spaceId, owner.Cookie, {
    canBeComplete: true,
  });
  const published = await NoteFilesHelper.publish(
    owner.Cookie,
    spaceId,
    noteId,
    new Uint8Array([
      1,
      2,
      3,
      4,
    ]),
    {
      mime: "image/png",
      name: "original.png",
    },
  );
  return {
    ...owner,
    spaceId,
    noteId,
    published,
    replacement: {
      itemId: published.itemId,
      fileId: published.file.id,
    },
  };
}

/**
 * Request publication without hiding error responses.
 *
 * @param Cookie - Authenticated owner
 * @param id - Reserved replacement UUID
 * @return Unparsed HTTP response
 */
async function __finish(Cookie: string, id: string) {
  return await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.FINISH(id), {
    method: "POST",
    headers: {
      Cookie,
    },
  });
}

describe("Notes attachment replacement", () => {
  describe("auth", () => {
    it("rejects foreign, missing and text targets without leaving generic uploads", async () => {
      const graph = await __graph();
      const foreign = await __graph();
      const textId = await NoteItemsHelper.createOne(
        graph.spaceId,
        graph.noteId,
        graph.Cookie,
      );
      await Promise.all(
        (
          [
            [
              graph.replacement,
              undefined,
              401,
            ],
            [
              graph.replacement,
              foreign.Cookie,
              404,
            ],
            [
              foreign.replacement,
              graph.Cookie,
              404,
            ],
            [
              {
                ...graph.replacement,
                itemId: textId,
              },
              graph.Cookie,
              404,
            ],
            [
              {
                ...graph.replacement,
                itemId: FilesHelper.createBaseData().id,
              },
              graph.Cookie,
              404,
            ],
            [
              {
                ...graph.replacement,
                fileId: FilesHelper.createBaseData().id,
              },
              graph.Cookie,
              409,
            ],
          ] as const
        ).map(async ([replacement, cookie, status]) => {
          const file = FilesHelper.createBaseData();
          const response = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            headers: cookie
              ? {
                  Cookie: cookie,
                }
              : {},
            body: JSON.stringify({
              spaceId: graph.spaceId,
              noteId: graph.noteId,
              replacement,
              files: [
                file,
              ],
            }),
          });
          expect(response.status).toBe(status);
          expect(await FilesHelper.getStateFromDb(file.id)).toEqual({
            file: null,
            upload: null,
          });
        }),
      );
      expect(
        (await NoteItemsHelper.getByIdFromDb(graph.published.itemId)).fileId,
      ).toBe(graph.published.file.id);
    });
  });

  describe("combined", () => {
    it("allows successive replacements without an old completion reverting the latest original", async () => {
      const graph = await __graph();
      const first = await NoteFilesHelper.publish(
        graph.Cookie,
        graph.spaceId,
        graph.noteId,
        new Uint8Array([
          2,
        ]),
        {},
        graph.replacement,
      );
      const second = await NoteFilesHelper.publish(
        graph.Cookie,
        graph.spaceId,
        graph.noteId,
        new Uint8Array([
          3,
        ]),
        {},
        {
          itemId: graph.published.itemId,
          fileId: first.file.id,
        },
      );
      expect(first.itemId).toBe(graph.published.itemId);
      expect(second.itemId).toBe(graph.published.itemId);
      expect((await __finish(graph.Cookie, first.file.id)).status).toBe(200);
      expect(
        (await NoteItemsHelper.getByIdFromDb(graph.published.itemId)).fileId,
      ).toBe(second.file.id);
    });
    it.each([
      [
        "video/mp4",
        "video",
      ],
      [
        "audio/wav",
        "audio",
      ],
      [
        "application/pdf",
        "pdf",
      ],
      [
        "application/octet-stream",
        "file",
      ],
      [
        "image/png",
        "image",
      ],
    ] as const)(
      "replaces with %s while preserving the same item, edits, position and copies",
      async (mime, type) => {
        const graph = await __graph();
        const copy = await NoteItemsHelper.duplicate(
          graph.spaceId,
          graph.noteId,
          graph.published.itemId,
          graph.Cookie,
        );
        expect(copy.status).toBe(201);
        const oldFileId = graph.published.file.id;
        const before = await NoteItemsHelper.getByIdFromDb(
          graph.published.itemId,
        );

        const file = FilesHelper.createBaseData({
          mime,
        });
        const replacement = {
          itemId: before.id,
          fileId: oldFileId,
        };
        await NoteFilesHelper.reserve(
          graph.Cookie,
          graph.spaceId,
          graph.noteId,
          [
            file,
          ],
          replacement,
        );
        await FilesHelper.bind(
          graph.Cookie,
          file.id,
          new Uint8Array([
            4,
            3,
            2,
            1,
          ]),
        );
        await FilesHelper.send(
          graph.Cookie,
          file.id,
          new Uint8Array([
            4,
            3,
          ]),
          0,
        );
        expect((await NoteItemsHelper.getByIdFromDb(before.id)).fileId).toBe(
          oldFileId,
        );
        expect(
          (
            await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(oldFileId), {
              headers: {
                Cookie: graph.Cookie,
              },
            })
          ).status,
        ).toBe(200);
        expect(
          (
            await NoteItemsHelper.patch(
              graph.spaceId,
              graph.noteId,
              before.id,
              graph.Cookie,
              {
                value: "Edited while loading",
                complete: true,
              },
            )
          ).status,
        ).toBe(204);
        await FilesHelper.send(
          graph.Cookie,
          file.id,
          new Uint8Array([
            2,
            1,
          ]),
          2,
        );
        const finished = await __finish(graph.Cookie, file.id);
        expect(finished.status).toBe(200);
        expect(await finished.json()).toEqual({
          itemId: before.id,
          noteId: graph.noteId,
          spaceId: graph.spaceId,
        });
        const after = await NoteItemsHelper.getByIdFromDb(before.id);
        expect(after).toMatchObject({
          id: before.id,
          createdAt: before.createdAt,
          noteId: before.noteId,
          value: "Edited while loading",
          complete: true,
          fileId: file.id,
          type,
        });
        expect(after.updatedAt > before.updatedAt).toBe(true);
        expect((await __finish(graph.Cookie, file.id)).status).toBe(200);
        expect(await NoteItemsHelper.getByIdFromDb(before.id)).toEqual(after);
        expect(
          (await NoteItemsHelper.getByIdFromDb(copy.body?.id)).fileId,
        ).toBe(graph.published.file.id);
        const items = await NoteItemsHelper.getByNoteId(graph.noteId);
        expect(items.map((item) => item.id)).toEqual([
          before.id,
          copy.body?.id,
        ]);
      },
    );

    it("recovers partial replacement context and cancels without changing the old item", async () => {
      const graph = await __graph();
      const before = await NoteItemsHelper.getByIdFromDb(
        graph.published.itemId,
      );
      const file = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(
        graph.Cookie,
        graph.spaceId,
        graph.noteId,
        [
          file,
        ],
        graph.replacement,
      );
      await FilesHelper.bind(graph.Cookie, file.id, new Uint8Array(4));
      await FilesHelper.send(graph.Cookie, file.id, new Uint8Array(2));
      const recovery = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
        headers: {
          Cookie: graph.Cookie,
        },
      });
      expect(await recovery.json()).toContainEqual(
        expect.objectContaining({
          id: file.id,
          replacement: graph.replacement,
          itemId: null,
          offset: 2,
        }),
      );
      expect((await __finish(graph.Cookie, file.id)).status).toBe(409);
      expect(await NoteItemsHelper.getByIdFromDb(before.id)).toEqual(before);
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.UPLOAD(file.id), {
            method: "DELETE",
            headers: {
              Cookie: graph.Cookie,
            },
          })
        ).status,
      ).toBe(204);
      expect(await NoteFilesHelper.getByUploadIdFromDb(file.id)).toBeNull();
      expect(await NoteItemsHelper.getByIdFromDb(before.id)).toEqual(before);
      const next = FilesHelper.createBaseData();
      expect(
        await NoteFilesHelper.reserve(
          graph.Cookie,
          graph.spaceId,
          graph.noteId,
          [
            next,
          ],
          graph.replacement,
        ),
      ).toHaveLength(1);
    });

    it("serializes competing reservations and rejects stale expected originals", async () => {
      const graph = await __graph();
      const files = [
        FilesHelper.createBaseData(),
        FilesHelper.createBaseData(),
      ];
      const responses = await Promise.all(
        files.map((file) =>
          ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            headers: {
              Cookie: graph.Cookie,
            },
            body: JSON.stringify({
              spaceId: graph.spaceId,
              noteId: graph.noteId,
              replacement: graph.replacement,
              files: [
                file,
              ],
            }),
          }),
        ),
      );
      expect(responses.map((response) => response.status).sort()).toEqual([
        201,
        409,
      ]);
      const winner =
        files[responses.findIndex((response) => response.status === 201)];
      const loser =
        files[responses.findIndex((response) => response.status === 409)];
      if (!(winner && loser)) {
        throw new Error("Missing competing reservations");
      }
      expect(await FilesHelper.getStateFromDb(loser.id)).toEqual({
        file: null,
        upload: null,
      });
      await NoteFilesHelper.reserve(
        graph.Cookie,
        graph.spaceId,
        graph.noteId,
        [
          winner,
        ],
        graph.replacement,
      );
      await FilesHelper.bind(graph.Cookie, winner.id, new Uint8Array(4));
      await FilesHelper.send(graph.Cookie, winner.id, new Uint8Array(4));
      const completed = await Promise.all([
        __finish(graph.Cookie, winner.id),
        __finish(graph.Cookie, winner.id),
      ]);
      expect(completed.map((response) => response.status)).toEqual([
        200,
        200,
      ]);
      expect(await completed[0]?.json()).toEqual(await completed[1]?.json());
      const stale = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
        method: "POST",
        headers: {
          Cookie: graph.Cookie,
        },
        body: JSON.stringify({
          spaceId: graph.spaceId,
          noteId: graph.noteId,
          replacement: graph.replacement,
          files: [
            loser,
          ],
        }),
      });
      expect(stale.status).toBe(409);
      expect(
        (await NoteItemsHelper.getByIdFromDb(graph.published.itemId)).fileId,
      ).toBe(winner.id);
    });

    it("rolls back publication when the original changes after reservation", async () => {
      const graph = await __graph();
      const file = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(
        graph.Cookie,
        graph.spaceId,
        graph.noteId,
        [
          file,
        ],
        graph.replacement,
      );
      await FilesHelper.bind(graph.Cookie, file.id, new Uint8Array(4));
      await FilesHelper.send(graph.Cookie, file.id, new Uint8Array(4));
      const newer = await FilesHelper.publish(
        graph.Cookie,
        new Uint8Array([
          5,
        ]),
        {
          mime: "image/png",
        },
      );
      // Inject a newer valid original to exercise a late comparison failure.
      await db
        .update(noteItemsTable)
        .set({
          fileId: newer.id,
        })
        .where(eq(noteItemsTable.id, graph.published.itemId));
      expect((await __finish(graph.Cookie, file.id)).status).toBe(409);
      expect((await FilesHelper.getStateFromDb(file.id)).file).toBeNull();
      expect(
        (await NoteItemsHelper.getByIdFromDb(graph.published.itemId)).fileId,
      ).toBe(newer.id);
    });

    it.each([
      "single",
      "selection",
    ] as const)(
      "follows %s item moves and survives deleting the old note",
      async (mode) => {
        const graph = await __graph();
        const targetSpaceId = await SpacesHelper.notes.createOne(
          graph.Cookie,
          graph.user.id,
        );
        const targetNoteId = await NotesHelper.createOne(
          targetSpaceId,
          graph.Cookie,
        );
        const file = FilesHelper.createBaseData();
        await NoteFilesHelper.reserve(
          graph.Cookie,
          graph.spaceId,
          graph.noteId,
          [
            file,
          ],
          graph.replacement,
        );
        const move =
          mode === "single"
            ? await NoteItemsHelper.move(
                graph.spaceId,
                graph.noteId,
                graph.published.itemId,
                graph.Cookie,
                {
                  targetSpaceId,
                  targetNoteId,
                },
              )
            : await NoteItemsHelper.moveMany(
                graph.spaceId,
                graph.noteId,
                {
                  noteItemIds: [
                    graph.published.itemId,
                  ],
                  targetSpaceId,
                  targetNoteId,
                },
                graph.Cookie,
              );
        expect(move.status).toBe(200);
        await NotesHelper.delete(graph.spaceId, graph.noteId, graph.Cookie);
        const recovery = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
          headers: {
            Cookie: graph.Cookie,
          },
        });
        expect(await recovery.json()).toContainEqual(
          expect.objectContaining({
            id: file.id,
            noteId: targetNoteId,
            spaceId: targetSpaceId,
            replacement: graph.replacement,
          }),
        );
        await FilesHelper.bind(graph.Cookie, file.id, new Uint8Array(4));
        await FilesHelper.send(graph.Cookie, file.id, new Uint8Array(4));
        const finished = await __finish(graph.Cookie, file.id);
        expect(finished.status).toBe(200);
        expect(await finished.json()).toEqual({
          itemId: graph.published.itemId,
          noteId: targetNoteId,
          spaceId: targetSpaceId,
        });
      },
    );

    it("abandons deleted targets without reviving them or breaking copies", async () => {
      const graph = await __graph();
      const copy = await NoteItemsHelper.duplicate(
        graph.spaceId,
        graph.noteId,
        graph.published.itemId,
        graph.Cookie,
      );
      const file = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(
        graph.Cookie,
        graph.spaceId,
        graph.noteId,
        [
          file,
        ],
        graph.replacement,
      );
      await FilesHelper.bind(graph.Cookie, file.id, new Uint8Array(4));
      await FilesHelper.send(graph.Cookie, file.id, new Uint8Array(4));
      await NoteItemsHelper.delete(
        graph.spaceId,
        graph.noteId,
        graph.published.itemId,
        graph.Cookie,
      );
      expect(await NoteFilesHelper.getByUploadIdFromDb(file.id)).toBeNull();
      expect((await __finish(graph.Cookie, file.id)).status).toBe(404);
      expect((await FilesHelper.getStateFromDb(file.id)).file).toBeNull();
      expect((await NoteItemsHelper.getByIdFromDb(copy.body?.id)).fileId).toBe(
        graph.published.file.id,
      );
    });
  });

  describe("other", () => {
    it("rejects replacement batches before reserving resources", async () => {
      const graph = await __graph();
      const files = [
        FilesHelper.createBaseData(),
        FilesHelper.createBaseData(),
      ];
      const response = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
        method: "POST",
        headers: {
          Cookie: graph.Cookie,
        },
        body: JSON.stringify({
          spaceId: graph.spaceId,
          noteId: graph.noteId,
          replacement: graph.replacement,
          files,
        }),
      });
      expect(response.status).toBe(400);
      await Promise.all(
        files.map(async (file) => {
          expect(await FilesHelper.getStateFromDb(file.id)).toEqual({
            file: null,
            upload: null,
          });
        }),
      );
    });
  });
});
