import { beforeAll, describe, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.DELETE.name} (notes values)`, () => {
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

  it("should cascade linked notes and their values when deleting the space", async ({
    expect,
  }) => {
    const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
    const note_1 = await NotesHelper.create(
      spaceId,
      {
        spaceId,
      },
      Cookie,
    );
    const note_2 = await NotesHelper.create(
      spaceId,
      {
        afterId: note_1.data.id,
        spaceId,
      },
      Cookie,
    );
    const noteValueId = await NotesValuesHelper.createOne(
      spaceId,
      note_2.data.id,
      Cookie,
    );

    const response = await SpacesHelper.delete(spaceId, Cookie);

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
