/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectValue, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";
import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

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

  describe("palette", () => {
    it.each([
      "selected",
      "all",
    ] as const)(
      "preserves fixed and inherited palettes in %s mode",
      async (mode) => {
        const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
        const fixed = await NotesHelper.createOne(spaceId, Cookie, {
          name: "Fixed",
          palette: "forest",
        });
        const inherited = await NotesHelper.createOne(spaceId, Cookie, {
          name: "Inherited",
          palette: null,
          afterId: fixed,
        });
        const targetSpaceId = await SpacesHelper.notes.createOne(
          Cookie,
          userId,
        );
        const result = await NotesHelper.copyMany(
          spaceId,
          {
            noteIds:
              mode === "all"
                ? null
                : [
                    fixed,
                    inherited,
                  ],
            targetSpaceId,
          },
          Cookie,
        );
        expectValue(result.status).toBe(201);
        expectValue(result.body?.map((note) => note.palette)).toEqual([
          "forest",
          null,
        ]);
        const fixedCopy = result.body?.[0];
        const inheritedCopy = result.body?.[1];
        expectValue(
          (await NotesHelper.getByIdFromDb(fixedCopy?.id)).palette,
        ).toBe("forest");
        expectValue(
          (await NotesHelper.getByIdFromDb(inheritedCopy?.id)).palette,
        ).toBeNull();
      },
    );
  });

  it("fails without authentication", async ({ expect }) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.COPY_MANY(sourceSpaceId),
      {
        body: JSON.stringify({
          noteIds: [
            sourceNoteId,
          ],
          targetSpaceId,
        }),
        method: "POST",
      },
    );

    expect(response.status).toBe(401);
    expect(await NotesHelper.getBySpaceId(targetSpaceId)).toEqual([]);
  });

  it("copies selected notes as a complete source-ordered target-head block", async ({
    expect,
  }) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const firstId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      canBeComplete: true,
      name: "First",
    });
    const secondId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      afterId: firstId,
      name: "Second",
    });
    const thirdId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      afterId: secondId,
      name: "Third",
    });
    const sourceItemId = await NoteItemsHelper.createOne(
      sourceSpaceId,
      firstId,
      Cookie,
      {
        complete: true,
        value: "Completed item",
      },
    );
    const sourceBefore = await NotesHelper.getBySpaceId(sourceSpaceId);

    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetFirstId = await NotesHelper.createOne(targetSpaceId, Cookie, {
      name: "Target first",
    });
    const targetSecondId = await NotesHelper.createOne(targetSpaceId, Cookie, {
      afterId: targetFirstId,
      name: "Target second",
    });

    const response = await NotesHelper.copyMany(
      sourceSpaceId,
      {
        noteIds: [
          thirdId,
          firstId,
        ],
        targetSpaceId,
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
      spaceId: targetSpaceId,
    });
    expect(firstCopy?.id).not.toBe(firstId);
    expect(firstCopy?.createdAt)._toBeISODate();
    expect(firstCopy?.items).toEqual([
      expect.objectContaining({
        complete: true,
        noteId: firstCopy?.id,
        value: "Completed item",
      }),
    ]);
    expect(firstCopy?.items[0]?.id).not.toBe(sourceItemId);
    expect(thirdCopy?.afterId).toBe(firstCopy?.id);

    const targetNotes = await NotesHelper.getBySpaceId(targetSpaceId);
    expect(
      SharedNotesHelper.sortByAfterId(targetNotes).map((note) => note.id),
    ).toEqual([
      firstCopy?.id,
      thirdCopy?.id,
      targetFirstId,
      targetSecondId,
    ]);
    expect(await NotesHelper.getBySpaceId(sourceSpaceId)).toEqual(sourceBefore);

    const target = await SpacesHelper.getByIdFromDb(targetSpaceId);
    expect(target.updatedAt).toBe(thirdCopy?.updatedAt);
  });

  it("copies every note only through the explicit copy-all mode", async ({
    expect,
  }) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const firstId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      name: "First",
    });
    await NotesHelper.createOne(sourceSpaceId, Cookie, {
      afterId: firstId,
      name: "Second",
    });
    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

    const response = await NotesHelper.copyMany(
      sourceSpaceId,
      {
        noteIds: null,
        targetSpaceId,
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
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetBefore = await SpacesHelper.getByIdFromDb(targetSpaceId);

    const response = await NotesHelper.copyMany(
      sourceSpaceId,
      {
        noteIds: null,
        targetSpaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(201);
    expect(response.body).toEqual([]);
    const targetAfter = await SpacesHelper.getByIdFromDb(targetSpaceId);
    expect(targetAfter.updatedAt).toBe(targetBefore.updatedAt);
  });

  it("creates nothing when one selected note is outside the source", async ({
    expect,
  }) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const otherSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
    const foreignNoteId = await NotesHelper.createOne(otherSpaceId, Cookie);

    const response = await NotesHelper.copyMany(
      sourceSpaceId,
      {
        noteIds: [
          sourceNoteId,
          foreignNoteId,
        ],
        targetSpaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(404);
    expect(response.statusMessage).toBe("Note not found");
    expect(await NotesHelper.getBySpaceId(targetSpaceId)).toEqual([]);
  });

  it("hides a target space owned by another user", async ({ expect }) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);
    const foreign = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    const targetSpaceId = await SpacesHelper.notes.createOne(
      foreign.Cookie,
      foreign.user.id,
    );

    const response = await NotesHelper.copyMany(
      sourceSpaceId,
      {
        noteIds: [
          sourceNoteId,
        ],
        targetSpaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(404);
    expect(response.statusMessage).toBe("Space not found");
    expect(await NotesHelper.getBySpaceId(targetSpaceId)).toEqual([]);
  });

  it.each([
    [
      "missing selected ids",
      NOTES_ENDPOINTS.COPY_MANY,
      (targetSpaceId: string) => ({
        targetSpaceId,
      }),
    ],
    [
      "empty selected ids",
      NOTES_ENDPOINTS.COPY_MANY,
      (targetSpaceId: string) => ({
        noteIds: [],
        targetSpaceId,
      }),
    ],
    [
      "selected ids combined with copy-all",
      NOTES_ENDPOINTS.COPY_ALL,
      (targetSpaceId: string) => ({
        noteIds: [
          "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        ],
        targetSpaceId,
      }),
    ],
  ])("rejects %s", async (_name, endpoint, createBody) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);

    const response = await ApiHelper.fetch(endpoint(sourceSpaceId), {
      body: JSON.stringify(createBody(targetSpaceId)),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expectValue(response.status).toBe(400);
    expectValue(await NotesHelper.getBySpaceId(targetSpaceId)).toEqual([]);
  });

  it("rejects the source space as the target", async ({ expect }) => {
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie);

    const response = await NotesHelper.copyMany(
      sourceSpaceId,
      {
        noteIds: [
          sourceNoteId,
        ],
        targetSpaceId: sourceSpaceId,
      },
      Cookie,
    );

    expect(response.status).toBe(400);
    expect(response.statusMessage).toBe(
      "Target space must be different from source space",
    );
  });
});
