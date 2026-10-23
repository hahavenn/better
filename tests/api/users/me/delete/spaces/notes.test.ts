import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${USERS_ENDPOINTS.ME.DELETE} (notes spaces)`, () => {
  it("should cascade the owned notes graph and preserve another user's graph", async () => {
    const credentials = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };
    const registered = await UsersHelper.register(credentials);
    const spaceId = await SpacesHelper.notes.createOne(
      registered.Cookie,
      registered.user.id,
    );
    const note = await NotesHelper.create(
      spaceId,
      {
        spaceId,
      },
      registered.Cookie,
    );
    const noteValueId = await NotesValuesHelper.createOne(
      spaceId,
      note.data.id,
      registered.Cookie,
    );
    const foreignCredentials = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };
    const foreign = await UsersHelper.register(foreignCredentials);
    const foreignSpaceId = await SpacesHelper.notes.createOne(
      foreign.Cookie,
      foreign.user.id,
    );
    const foreignNote = await NotesHelper.create(
      foreignSpaceId,
      {
        spaceId: foreignSpaceId,
      },
      foreign.Cookie,
    );
    const foreignNoteValueId = await NotesValuesHelper.createOne(
      foreignSpaceId,
      foreignNote.data.id,
      foreign.Cookie,
    );

    const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
      body: JSON.stringify(credentials),
      headers: {
        Cookie: registered.Cookie,
      },
      method: "DELETE",
    });

    expect(response.status).toBe(204);
    await SpacesHelper.ensureNotInDb({
      id: spaceId,
    });
    await SpacesNotesSettingsHelper.ensureNotInDb(spaceId);
    await NotesHelper.ensureNotInDb({
      id: note.data.id,
    });
    await NotesValuesHelper.ensureNotInDb({
      id: noteValueId,
    });
    await expect(
      SpacesHelper.getByIdFromDb(foreignSpaceId),
    ).resolves.toBeDefined();
    await expect(
      SpacesNotesSettingsHelper.getBySpaceIdFromDb(foreignSpaceId),
    ).resolves.not.toBeNull();
    await expect(
      NotesHelper.getByIdFromDb(foreignNote.data.id),
    ).resolves.toBeDefined();
    await expect(
      NotesValuesHelper.getByIdFromDb(foreignNoteValueId),
    ).resolves.toBeDefined();
  });
});
