/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.DELETE.name} (note items)`, () => {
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

  it("should cascade linked notes and their values when deleting the space", async ({
    expect,
  }) => {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const note_1 = await NotesHelper.create(
      spaceId,
      {
        spaceId,
      },
      Cookie,
    );
    const note_2 = await NotesHelper.create(
      spaceId,
      {
        afterId: note_1.data.id,
        spaceId,
      },
      Cookie,
    );
    const noteItemId = await NoteItemsHelper.createOne(
      spaceId,
      note_2.data.id,
      Cookie,
    );

    const response = await SpacesHelper.delete(spaceId, Cookie);

    expect(response.status).toBe(204);
    await NotesHelper.ensureNotInDb({
      id: note_1.data.id,
    });
    await NotesHelper.ensureNotInDb({
      id: note_2.data.id,
    });
    await NoteItemsHelper.ensureNotInDb({
      id: noteItemId,
    });
  });
  it("cascades attachment bindings without breaking copies in another space", {
    tags: [
      "files",
    ],
  }, async ({ expect }) => {
    const source = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourceNote = await NotesHelper.createOne(source, Cookie);
    const target = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetNote = await NotesHelper.createOne(target, Cookie);
    const published = await NoteFilesHelper.publish(
      Cookie,
      source,
      sourceNote,
      new Uint8Array([
        1,
      ]),
    );
    const pending = FilesHelper.createBaseData();
    await NoteFilesHelper.reserve(Cookie, source, sourceNote, [
      pending,
    ]);
    const copy = await NoteItemsHelper.copy(
      source,
      sourceNote,
      published.itemId,
      Cookie,
      {
        targetSpaceId: target,
        targetNoteId: targetNote,
      },
    );
    expect(copy.status).toBe(201);
    expect((await SpacesHelper.delete(source, Cookie)).status).toBe(204);
    expect(
      await NoteFilesHelper.getByUploadIdFromDb(published.file.id),
    ).toBeNull();
    expect(await NoteFilesHelper.getByUploadIdFromDb(pending.id)).toBeNull();
    expect((await FilesHelper.getStateFromDb(published.file.id)).file?.id).toBe(
      published.file.id,
    );
    expect(
      (
        await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(published.file.id), {
          headers: {
            Cookie,
          },
        })
      ).status,
    ).toBe(200);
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
  });
});
