/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.MOVE_MANY.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const registered = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    Cookie = registered.Cookie;
    userId = registered.user.id;
  });

  it("moves selected notes as a source-ordered target-head block", async ({
    expect,
  }) => {
    const sourceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const firstId = await NotesHelper.createOne(sourceId, Cookie, {
      name: "First",
    });
    const secondId = await NotesHelper.createOne(sourceId, Cookie, {
      afterId: firstId,
      name: "Second",
    });
    const thirdId = await NotesHelper.createOne(sourceId, Cookie, {
      afterId: secondId,
      name: "Third",
    });
    await NoteItemsHelper.createOne(sourceId, firstId, Cookie, {
      value: "Preserved",
    });
    const targetId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetHeadId = await NotesHelper.createOne(targetId, Cookie, {
      name: "Target",
    });

    const response = await NotesHelper.moveMany(
      sourceId,
      {
        noteIds: [
          thirdId,
          firstId,
        ],
        targetSpaceId: targetId,
      },
      Cookie,
    );

    expect(response.status).toBe(200);
    expect(response.body?.map((note) => note.id)).toEqual([
      firstId,
      thirdId,
    ]);
    expect(response.body?.[0]?.items[0]?.value).toBe("Preserved");
    expect(
      SharedNotesHelper.sortByAfterId(
        await NotesHelper.getBySpaceId(sourceId),
      ).map((note) => note.id),
    ).toEqual([
      secondId,
    ]);
    expect(
      SharedNotesHelper.sortByAfterId(
        await NotesHelper.getBySpaceId(targetId),
      ).map((note) => note.id),
    ).toEqual([
      firstId,
      thirdId,
      targetHeadId,
    ]);
  });

  it("moves every note only through explicit move-all", async ({ expect }) => {
    const sourceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const noteId = await NotesHelper.createOne(sourceId, Cookie);
    const targetId = await SpacesHelper.notes.createOne(Cookie, userId);

    const response = await NotesHelper.moveMany(
      sourceId,
      {
        noteIds: null,
        targetSpaceId: targetId,
      },
      Cookie,
    );

    expect(response.status).toBe(200);
    expect(response.body?.map((note) => note.id)).toEqual([
      noteId,
    ]);
    expect(await NotesHelper.getBySpaceId(sourceId)).toEqual([]);
  });

  it("rejects one foreign selected id without moving anything", async ({
    expect,
  }) => {
    const sourceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const otherId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetId = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourceNoteId = await NotesHelper.createOne(sourceId, Cookie);
    const foreignNoteId = await NotesHelper.createOne(otherId, Cookie);

    const response = await NotesHelper.moveMany(
      sourceId,
      {
        noteIds: [
          sourceNoteId,
          foreignNoteId,
        ],
        targetSpaceId: targetId,
      },
      Cookie,
    );

    expect(response.status).toBe(404);
    expect((await NotesHelper.getByIdFromDb(sourceNoteId)).spaceId).toBe(
      sourceId,
    );
    expect(await NotesHelper.getBySpaceId(targetId)).toEqual([]);
  });
});
