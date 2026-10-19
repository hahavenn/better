import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(`${USERS_ENDPOINTS.ME.DELETE} (notes workspaces)`, () => {
  it("should cascade the owned notes graph and preserve another user's graph", async () => {
    const credentials = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };
    const registered = await UsersHelper.register(credentials);
    const workspaceId = await WorkspacesHelper.notes.createOne(
      registered.Cookie,
      registered.user.id,
    );
    const note = await NotesHelper.create(
      workspaceId,
      {
        workspaceId,
      },
      registered.Cookie,
    );
    const noteValueId = await NotesValuesHelper.createOne(
      workspaceId,
      note.data.id,
      registered.Cookie,
    );
    const foreignCredentials = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };
    const foreign = await UsersHelper.register(foreignCredentials);
    const foreignWorkspaceId = await WorkspacesHelper.notes.createOne(
      foreign.Cookie,
      foreign.user.id,
    );
    const foreignNote = await NotesHelper.create(
      foreignWorkspaceId,
      {
        workspaceId: foreignWorkspaceId,
      },
      foreign.Cookie,
    );
    const foreignNoteValueId = await NotesValuesHelper.createOne(
      foreignWorkspaceId,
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
    await WorkspacesHelper.ensureNotInDb({
      id: workspaceId,
    });
    await WorkspacesNotesSettingsHelper.ensureNotInDb(workspaceId);
    await NotesHelper.ensureNotInDb({
      id: note.data.id,
    });
    await NotesValuesHelper.ensureNotInDb({
      id: noteValueId,
    });
    await expect(
      WorkspacesHelper.getByIdFromDb(foreignWorkspaceId),
    ).resolves.toBeDefined();
    await expect(
      WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(foreignWorkspaceId),
    ).resolves.not.toBeNull();
    await expect(
      NotesHelper.getByIdFromDb(foreignNote.data.id),
    ).resolves.toBeDefined();
    await expect(
      NotesValuesHelper.getByIdFromDb(foreignNoteValueId),
    ).resolves.toBeDefined();
  });
});
