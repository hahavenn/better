import { beforeAll, describe, it } from "vitest";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("should delete all notes and their values when space is deleted", () => {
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

  it("should delete all space notes with their values (including notes linked by afterId) with the space", async ({
    expect,
  }) => {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

    const note_1Id = await NotesHelper.createOne(spaceId, Cookie);
    const note_1Value_1Id = await NotesValuesHelper.createOne(
      spaceId,
      note_1Id,
      Cookie,
    );
    const note_1Value_2Id = await NotesValuesHelper.createOne(
      spaceId,
      note_1Id,
      Cookie,
    );

    const note_2Id = await NotesHelper.createOne(spaceId, Cookie, {
      afterId: note_1Id,
    });
    const note_2Value_1Id = await NotesValuesHelper.createOne(
      spaceId,
      note_2Id,
      Cookie,
    );

    const response = await SpacesHelper.delete(spaceId, Cookie);

    expect(response.status).toBe(204);

    await SpacesHelper.ensureNotInDb({
      id: spaceId,
    });

    await NotesHelper.ensureNotInDb({
      id: note_1Id,
    });
    await NotesHelper.ensureNotInDb({
      id: note_2Id,
    });

    await NotesValuesHelper.ensureNotInDb({
      id: note_1Value_1Id,
    });
    await NotesValuesHelper.ensureNotInDb({
      id: note_1Value_2Id,
    });
    await NotesValuesHelper.ensureNotInDb({
      id: note_2Value_1Id,
    });
  });
});
