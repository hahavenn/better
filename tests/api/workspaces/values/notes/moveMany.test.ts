import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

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
    const sourceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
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
    await NotesValuesHelper.createOne(sourceId, firstId, Cookie, {
      value: "Preserved",
    });
    const targetId = await WorkspacesHelper.notes.createOne(Cookie, userId);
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
        targetWorkspaceId: targetId,
      },
      Cookie,
    );

    expect(response.status).toBe(200);
    expect(response.body?.map((note) => note.id)).toEqual([
      firstId,
      thirdId,
    ]);
    expect(response.body?.[0]?.values[0]?.value).toBe("Preserved");
    expect(
      SharedNotesHelper.sortByAfterId(
        await NotesHelper.getByWorkspaceId(sourceId),
      ).map((note) => note.id),
    ).toEqual([
      secondId,
    ]);
    expect(
      SharedNotesHelper.sortByAfterId(
        await NotesHelper.getByWorkspaceId(targetId),
      ).map((note) => note.id),
    ).toEqual([
      firstId,
      thirdId,
      targetHeadId,
    ]);
  });

  it("moves every note only through explicit move-all", async ({ expect }) => {
    const sourceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const noteId = await NotesHelper.createOne(sourceId, Cookie);
    const targetId = await WorkspacesHelper.notes.createOne(Cookie, userId);

    const response = await NotesHelper.moveMany(
      sourceId,
      {
        noteIds: null,
        targetWorkspaceId: targetId,
      },
      Cookie,
    );

    expect(response.status).toBe(200);
    expect(response.body?.map((note) => note.id)).toEqual([
      noteId,
    ]);
    expect(await NotesHelper.getByWorkspaceId(sourceId)).toEqual([]);
  });

  it("rejects one foreign selected id without moving anything", async ({
    expect,
  }) => {
    const sourceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const otherId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const targetId = await WorkspacesHelper.notes.createOne(Cookie, userId);
    const sourceNoteId = await NotesHelper.createOne(sourceId, Cookie);
    const foreignNoteId = await NotesHelper.createOne(otherId, Cookie);

    const response = await NotesHelper.moveMany(
      sourceId,
      {
        noteIds: [
          sourceNoteId,
          foreignNoteId,
        ],
        targetWorkspaceId: targetId,
      },
      Cookie,
    );

    expect(response.status).toBe(404);
    expect((await NotesHelper.getByIdFromDb(sourceNoteId)).workspaceId).toBe(
      sourceId,
    );
    expect(await NotesHelper.getByWorkspaceId(targetId)).toEqual([]);
  });
});
