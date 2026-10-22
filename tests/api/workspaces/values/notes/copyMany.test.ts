import { beforeAll, describe, expect as expectValue, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(NOTES_ENDPOINTS.COPY_MANY.name, () => {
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

  it("fails without authentication", async ({ expect }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const sourceNoteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie);
    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.COPY_MANY(sourceWorkspaceId),
      {
        body: JSON.stringify({
          noteIds: [
            sourceNoteId,
          ],
          targetWorkspaceId,
        }),
        method: "POST",
      },
    );

    expect(response.status).toBe(401);
    expect(await NotesHelper.getByWorkspaceId(targetWorkspaceId)).toEqual([]);
  });

  it("copies selected notes as a complete source-ordered target-head block", async ({
    expect,
  }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const firstId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      canBeComplete: true,
      name: "First",
    });
    const secondId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      afterId: firstId,
      name: "Second",
    });
    const thirdId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      afterId: secondId,
      name: "Third",
    });
    const sourceValueId = await NotesValuesHelper.createOne(
      sourceWorkspaceId,
      firstId,
      Cookie,
      {
        complete: true,
        value: "Completed value",
      },
    );
    const sourceBefore = await NotesHelper.getByWorkspaceId(sourceWorkspaceId);

    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const targetFirstId = await NotesHelper.createOne(
      targetWorkspaceId,
      Cookie,
      {
        name: "Target first",
      },
    );
    const targetSecondId = await NotesHelper.createOne(
      targetWorkspaceId,
      Cookie,
      {
        afterId: targetFirstId,
        name: "Target second",
      },
    );

    const response = await NotesHelper.copyMany(
      sourceWorkspaceId,
      {
        noteIds: [
          thirdId,
          firstId,
        ],
        targetWorkspaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(201);
    expect(response.body?.map((note) => note.name)).toEqual([
      "First",
      "Third",
    ]);
    const firstCopy = response.body?.[0];
    const thirdCopy = response.body?.[1];
    expect(firstCopy).toMatchObject({
      afterId: null,
      canBeComplete: true,
      workspaceId: targetWorkspaceId,
    });
    expect(firstCopy?.id).not.toBe(firstId);
    expect(firstCopy?.createdAt)._toBeISODate();
    expect(firstCopy?.values).toEqual([
      expect.objectContaining({
        complete: true,
        noteId: firstCopy?.id,
        value: "Completed value",
      }),
    ]);
    expect(firstCopy?.values[0]?.id).not.toBe(sourceValueId);
    expect(thirdCopy?.afterId).toBe(firstCopy?.id);

    const targetNotes = await NotesHelper.getByWorkspaceId(targetWorkspaceId);
    expect(
      SharedNotesHelper.sortByAfterId(targetNotes).map((note) => note.id),
    ).toEqual([
      firstCopy?.id,
      thirdCopy?.id,
      targetFirstId,
      targetSecondId,
    ]);
    expect(await NotesHelper.getByWorkspaceId(sourceWorkspaceId)).toEqual(
      sourceBefore,
    );

    const target = await WorkspacesHelper.getByIdFromDb(targetWorkspaceId);
    expect(target.updatedAt).toBe(thirdCopy?.updatedAt);
  });

  it("copies every note only through the explicit copy-all mode", async ({
    expect,
  }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const firstId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      name: "First",
    });
    await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
      afterId: firstId,
      name: "Second",
    });
    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );

    const response = await NotesHelper.copyMany(
      sourceWorkspaceId,
      {
        noteIds: null,
        targetWorkspaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(201);
    expect(response.body?.map((note) => note.name)).toEqual([
      "First",
      "Second",
    ]);
  });

  it("does not touch the target when copy-all source is empty", async ({
    expect,
  }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const targetBefore =
      await WorkspacesHelper.getByIdFromDb(targetWorkspaceId);

    const response = await NotesHelper.copyMany(
      sourceWorkspaceId,
      {
        noteIds: null,
        targetWorkspaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(201);
    expect(response.body).toEqual([]);
    const targetAfter = await WorkspacesHelper.getByIdFromDb(targetWorkspaceId);
    expect(targetAfter.updatedAt).toBe(targetBefore.updatedAt);
  });

  it("creates nothing when one selected note is outside the source", async ({
    expect,
  }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const otherWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const sourceNoteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie);
    const foreignNoteId = await NotesHelper.createOne(otherWorkspaceId, Cookie);

    const response = await NotesHelper.copyMany(
      sourceWorkspaceId,
      {
        noteIds: [
          sourceNoteId,
          foreignNoteId,
        ],
        targetWorkspaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Note not found");
    expect(await NotesHelper.getByWorkspaceId(targetWorkspaceId)).toEqual([]);
  });

  it("hides a target workspace owned by another user", async ({ expect }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const sourceNoteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie);
    const foreign = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      foreign.Cookie,
      foreign.user.id,
    );

    const response = await NotesHelper.copyMany(
      sourceWorkspaceId,
      {
        noteIds: [
          sourceNoteId,
        ],
        targetWorkspaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");
    expect(await NotesHelper.getByWorkspaceId(targetWorkspaceId)).toEqual([]);
  });

  it.each([
    [
      "missing selected ids",
      NOTES_ENDPOINTS.COPY_MANY,
      (targetWorkspaceId: string) => ({
        targetWorkspaceId,
      }),
    ],
    [
      "empty selected ids",
      NOTES_ENDPOINTS.COPY_MANY,
      (targetWorkspaceId: string) => ({
        noteIds: [],
        targetWorkspaceId,
      }),
    ],
    [
      "selected ids combined with copy-all",
      NOTES_ENDPOINTS.COPY_ALL,
      (targetWorkspaceId: string) => ({
        noteIds: [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
        targetWorkspaceId,
      }),
    ],
  ])("rejects %s", async (_name, endpoint, createBody) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const targetWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );

    const response = await ApiHelper.fetch(endpoint(sourceWorkspaceId), {
      body: JSON.stringify(createBody(targetWorkspaceId)),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expectValue(response.status).toBe(400);
    expectValue(await NotesHelper.getByWorkspaceId(targetWorkspaceId)).toEqual(
      [],
    );
  });

  it("rejects the source workspace as the target", async ({ expect }) => {
    const sourceWorkspaceId = await WorkspacesHelper.notes.createOne(
      Cookie,
      userId,
    );
    const sourceNoteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie);

    const response = await NotesHelper.copyMany(
      sourceWorkspaceId,
      {
        noteIds: [
          sourceNoteId,
        ],
        targetWorkspaceId: sourceWorkspaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      "Target workspace must be different from source workspace",
    );
  });
});
