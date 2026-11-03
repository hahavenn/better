import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${USERS_ENDPOINTS.ME.DELETE} (notes spaces)`, () => {
  it("should cascade the owned notes graph and preserve another user's graph", async () => {
    const credentials = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };
    const registered = await UsersHelper.register(credentials);
    const { data: createdSpaces } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(registered.user.id, {
          baseSettings: {
            deleteRequiresPassword: true,
            pinned: false,
          },
        }),
      ],
      registered.Cookie,
    );
    const spaceId = createdSpaces.success[0]?.id;
    if (!spaceId) {
      throw new Error("Protected space not created");
    }
    const note = await NotesHelper.create(
      spaceId,
      {
        spaceId,
      },
      registered.Cookie,
    );
    const noteItemId = await NoteItemsHelper.createOne(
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
    const foreignNoteItemId = await NoteItemsHelper.createOne(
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
    await NoteItemsHelper.ensureNotInDb({
      id: noteItemId,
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
      NoteItemsHelper.getByIdFromDb(foreignNoteItemId),
    ).resolves.toBeDefined();
  });
});
