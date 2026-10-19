import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(`${WORKSPACES_ENDPOINTS.DELETE.name} (notes values)`, () => {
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

  it("should cascade linked notes and their values when deleting the workspace", async ({
    expect,
  }) => {
    const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, userId);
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
    const noteValueId = await NotesValuesHelper.createOne(
      workspaceId,
      note_2.data.id,
      Cookie,
    );

    const response = await WorkspacesHelper.delete(workspaceId, Cookie);

    expect(response.status).toBe(204);
    await NotesHelper.ensureNotInDb({
      id: note_1.data.id,
    });
    await NotesHelper.ensureNotInDb({
      id: note_2.data.id,
    });
    await NotesValuesHelper.ensureNotInDb({
      id: noteValueId,
    });
  });
});
