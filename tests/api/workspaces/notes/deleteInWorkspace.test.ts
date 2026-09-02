import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import NotesHelper from "../../../helpers/notes/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

describe("should delete all notes when workspace is deleted", () => {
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

  it("should delete all workspace notes (including linked by afterId) with the workspace", async ({
    expect,
  }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const note_1 = await NotesHelper.create(
      workspaceId,
      {
        workspaceId,
      },
      Cookie,
    );

    const note_2 = await NotesHelper.create(
      workspaceId,
      {
        afterId: note_1.data.id,
        workspaceId,
      },
      Cookie,
    );

    const note_3 = await NotesHelper.create(
      workspaceId,
      {
        afterId: note_2.data.id,
        workspaceId,
      },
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
      id: note_1.data.id,
    });
    await NotesHelper.ensureNotInDb({
      id: note_2.data.id,
    });
    await NotesHelper.ensureNotInDb({
      id: note_3.data.id,
    });
  });
});
