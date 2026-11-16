/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("should delete note items when note is deleted", () => {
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

  it("should delete note items with the note", async ({ expect }) => {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

    const note_1Id = await NotesHelper.createOne(spaceId, Cookie);
    const note_1Item_1Id = await NoteItemsHelper.createOne(
      spaceId,
      note_1Id,
      Cookie,
    );
    const note_1Item_2Id = await NoteItemsHelper.createOne(
      spaceId,
      note_1Id,
      Cookie,
    );

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.DELETE(spaceId, note_1Id),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(204);

    await NotesHelper.ensureNotInDb({
      id: note_1Id,
    });

    await NoteItemsHelper.ensureNotInDb({
      id: note_1Item_1Id,
    });
    await NoteItemsHelper.ensureNotInDb({
      id: note_1Item_2Id,
    });
  });
});
