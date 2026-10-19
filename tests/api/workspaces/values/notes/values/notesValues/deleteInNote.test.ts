import { beforeAll, describe, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe("should delete note values when note is deleted", () => {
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

  it("should delete note values with the note", async ({ expect }) => {
    const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, userId);

    const note_1Id = await NotesHelper.createOne(workspaceId, Cookie);
    const note_1Value_1Id = await NotesValuesHelper.createOne(
      workspaceId,
      note_1Id,
      Cookie,
    );
    const note_1Value_2Id = await NotesValuesHelper.createOne(
      workspaceId,
      note_1Id,
      Cookie,
    );

    const response = await ApiHelper.fetch(
      NOTES_ENDPOINTS.DELETE(workspaceId, note_1Id),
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

    await NotesValuesHelper.ensureNotInDb({
      id: note_1Value_1Id,
    });
    await NotesValuesHelper.ensureNotInDb({
      id: note_1Value_2Id,
    });
  });
});
