import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../../helpers/api/index.js";
import NotesHelper from "../../../../helpers/notes/index.js";
import NotesValuesHelper from "../../../../helpers/notesValues/index.js";
import UsersHelper from "../../../../helpers/users/index.js";
import WorkspacesHelper from "../../../../helpers/workspaces/index.js";

describe("should delete all notes and their values when workspace is deleted", () => {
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

  it("should delete all workspace notes with their values (including notes linked by afterId) with the workspace", async ({
    expect,
  }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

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

    const note_2Id = await NotesHelper.createOne(workspaceId, Cookie, {
      afterId: note_1Id,
    });
    const note_2Value_1Id = await NotesValuesHelper.createOne(
      workspaceId,
      note_2Id,
      Cookie,
    );

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE(workspaceId),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(204);

    await WorkspacesHelper.ensureNotInDb({
      id: workspaceId,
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
