/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeAll, describe, expect, it } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";
import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";
import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("Notes attachment lifecycle", () => {
  let Cookie: string;
  let userId: string;
  beforeAll(async () => {
    const owner = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    });
    Cookie = owner.Cookie;
    userId = owner.user.id;
  });

  async function destination() {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const noteId = await NotesHelper.createOne(spaceId, Cookie);
    return {
      spaceId,
      noteId,
    };
  }

  describe("auth", () => {
    it("rejects foreign destinations and mismatched space/note pairs", async () => {
      const target = await destination();
      const another = await destination();
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const body = {
        ...target,
        files: [
          FilesHelper.createBaseData(),
        ],
      };
      expect(
        (
          await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            body: JSON.stringify(body),
          })
        ).status,
      ).toBe(401);
      expect(
        (
          await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            headers: {
              Cookie: foreign.Cookie,
            },
            body: JSON.stringify(body),
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            headers: {
              Cookie,
            },
            body: JSON.stringify({
              ...body,
              noteId: another.noteId,
            }),
          })
        ).status,
      ).toBe(404);
    });
  });

  describe("other", () => {
    it("preserves selection order and publishes one stable item despite repeated finish", async () => {
      const { spaceId, noteId } = await destination();
      const files = [
        FilesHelper.createBaseData({
          name: "first.png",
          mime: "image/png",
        }),
        FilesHelper.createBaseData({
          name: "second.pdf",
          mime: "application/pdf",
        }),
      ];
      const reserved = await NoteFilesHelper.reserve(
        Cookie,
        spaceId,
        noteId,
        files,
      );
      expect(reserved.map((row) => row.id)).toEqual(
        files.map((file) => file.id),
      );
      const first = reserved[0];
      const second = reserved[1];
      if (!(first && second)) {
        throw new Error("Missing reserved originals");
      }
      expect(first.createdAt < second.createdAt).toBe(true);
      await Promise.all(
        files.map((file) =>
          FilesHelper.bind(Cookie, file.id, new Uint8Array(4)),
        ),
      );
      await FilesHelper.send(Cookie, files[1]?.id ?? "", new Uint8Array(4));
      const finish = await ApiHelper.fetch(
        NOTE_FILE_ENDPOINTS.FINISH(files[1]?.id ?? ""),
        {
          method: "POST",
          headers: {
            Cookie,
          },
        },
      );
      expect(finish.status).toBe(200);
      const result = await finish.json();
      const again = await ApiHelper.fetch(
        NOTE_FILE_ENDPOINTS.FINISH(files[1]?.id ?? ""),
        {
          method: "POST",
          headers: {
            Cookie,
          },
        },
      );
      expect(await again.json()).toEqual(result);
      await FilesHelper.send(Cookie, files[0]?.id ?? "", new Uint8Array(4));
      expect(
        (
          await ApiHelper.fetch(
            NOTE_FILE_ENDPOINTS.FINISH(files[0]?.id ?? ""),
            {
              method: "POST",
              headers: {
                Cookie,
              },
            },
          )
        ).status,
      ).toBe(200);
      const full = await ApiHelper.fetch(SPACES_ENDPOINTS.GET_FULL(spaceId), {
        headers: {
          Cookie,
        },
      });
      const body = await full.json();
      expect(
        body.values[0].items.map((item: { fileId: string }) => item.fileId),
      ).toEqual(files.map((file) => file.id));
      expect(
        body.values[0].items.map((item: { type: string }) => item.type),
      ).toEqual([
        "image",
        "pdf",
      ]);
      expect(body.values[0].items[0].file).toEqual(files[0]);
      expect(body.updatedAt).toBe(body.values[0].updatedAt);
    });

    it("finishes in the current space after the note moves during transmission", async () => {
      const source = await destination();
      const target = await destination();
      const file = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(Cookie, source.spaceId, source.noteId, [
        file,
      ]);
      await FilesHelper.bind(Cookie, file.id, new Uint8Array(4));
      await FilesHelper.send(Cookie, file.id, new Uint8Array(2));
      expect(
        (
          await NotesHelper.move(
            source.spaceId,
            source.noteId,
            target.spaceId,
            Cookie,
          )
        ).status,
      ).toBe(200);
      const recovery = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
        headers: {
          Cookie,
        },
      });
      expect(await recovery.json()).toContainEqual(
        expect.objectContaining({
          id: file.id,
          spaceId: target.spaceId,
          noteId: source.noteId,
          offset: 2,
        }),
      );
      await FilesHelper.send(Cookie, file.id, new Uint8Array(2), 2);
      const completed = await ApiHelper.fetch(
        NOTE_FILE_ENDPOINTS.FINISH(file.id),
        {
          method: "POST",
          headers: {
            Cookie,
          },
        },
      );
      expect(completed.status).toBe(200);
      expect(await completed.json()).toMatchObject({
        spaceId: target.spaceId,
        noteId: source.noteId,
      });
    });

    it("denies deleted destinations while keeping another copy of the original accessible", async () => {
      const source = await destination();
      const target = await destination();
      const attached = await NoteFilesHelper.publish(
        Cookie,
        source.spaceId,
        source.noteId,
        new Uint8Array([
          1,
          2,
          3,
        ]),
        {
          mime: "audio/wav",
        },
      );
      const copy = await NoteItemsHelper.copy(
        source.spaceId,
        source.noteId,
        attached.itemId,
        Cookie,
        {
          targetSpaceId: target.spaceId,
          targetNoteId: target.noteId,
        },
      );
      expect(copy.status).toBe(201);
      expect(copy.body).toMatchObject({
        file: attached.file,
        fileId: attached.file.id,
        type: "audio",
      });
      const pending = FilesHelper.createBaseData();
      await NoteFilesHelper.reserve(Cookie, source.spaceId, source.noteId, [
        pending,
      ]);
      await FilesHelper.bind(Cookie, pending.id, new Uint8Array(4));
      await NotesHelper.delete(source.spaceId, source.noteId, Cookie);
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(pending.id), {
            method: "HEAD",
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.FINISH(pending.id), {
            method: "POST",
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(attached.file.id), {
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(200);
      await NoteItemsHelper.delete(
        target.spaceId,
        target.noteId,
        copy.body?.id ?? "",
        Cookie,
      );
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(attached.file.id), {
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(404);
    });

    it.each([
      [
        "image/png",
        "image",
      ],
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
        "image/svg+xml",
        "file",
      ],
    ])(
      "preserves %s originals through note copies and space duplication",
      async (mime, type) => {
        const source = await destination();
        const target = await destination();
        const attached = await NoteFilesHelper.publish(
          Cookie,
          source.spaceId,
          source.noteId,
          new Uint8Array([
            1,
          ]),
          {
            mime,
          },
        );
        const copy = await NotesHelper.copy(
          source.spaceId,
          source.noteId,
          target.spaceId,
          Cookie,
        );
        expect(copy.status).toBe(201);
        expect(copy.body?.items[0]).toMatchObject({
          fileId: attached.file.id,
          file: attached.file,
          type,
        });
        const duplicate = await SpacesHelper.duplicate(source.spaceId, Cookie);
        expect(duplicate.status).toBe(201);
        const full = await ApiHelper.fetch(
          SPACES_ENDPOINTS.GET_FULL(duplicate.body?.id ?? ""),
          {
            headers: {
              Cookie,
            },
          },
        );
        expect((await full.json()).values[0].items[0]).toMatchObject({
          fileId: attached.file.id,
          file: attached.file,
          type,
        });
        expect(
          (
            await NoteItemsHelper.patch(
              source.spaceId,
              source.noteId,
              attached.itemId,
              Cookie,
              {
                value: "Caption",
              },
            )
          ).status,
        ).toBe(204);
        expect(
          (
            await NoteItemsHelper.patch(
              source.spaceId,
              source.noteId,
              attached.itemId,
              Cookie,
              {
                type: "text",
              },
            )
          ).status,
        ).toBe(404);
        expect(
          (
            await NoteItemsHelper.patch(
              source.spaceId,
              source.noteId,
              attached.itemId,
              Cookie,
              {
                fileId: FilesHelper.createBaseData().id,
              },
            )
          ).status,
        ).toBe(400);
      },
    );

    it("uses canonical server metadata for file copies and always returns null file keys for text", async () => {
      const { spaceId, noteId } = await destination();
      const file = await FilesHelper.publish(
        Cookie,
        new Uint8Array([
          1,
        ]),
        {
          mime: "image/png",
          name: "canonical.png",
        },
      );
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
        type: "image",
        fileId: file.id,
        file: {
          ...file,
          name: "forged.png",
        },
      });
      await NoteItemsHelper.createOne(spaceId, noteId, Cookie);
      const full = await ApiHelper.fetch(SPACES_ENDPOINTS.GET_FULL(spaceId), {
        headers: {
          Cookie,
        },
      });
      const items = (await full.json()).values[0].items;
      expect(items[0].file).toEqual(file);
      expect(items[1]).toMatchObject({
        type: "text",
        file: null,
        fileId: null,
      });
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const foreignFile = await FilesHelper.publish(
        foreign.Cookie,
        new Uint8Array([
          1,
        ]),
      );
      const response = await ApiHelper.fetch(
        NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
        {
          method: "POST",
          headers: {
            Cookie,
          },
          body: JSON.stringify([
            NoteItemsHelper.createBaseData(noteId, {
              type: "file",
              fileId: foreignFile.id,
              file: foreignFile,
            }),
          ]),
        },
      );
      expect(response.status).toBe(404);
    });
  });
});
