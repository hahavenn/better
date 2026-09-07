import { describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

describe(`${WORKSPACES_ENDPOINTS.GET} (notes settings)`, () => {
  it("should return settings matching the settings row in db", async () => {
    const { Cookie, user } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    const settingsToCreate = WorkspacesNotesSettingsHelper.createBaseData({
      progressBar: true,
    });

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name: ApiHelper.generate(),
      settings: settingsToCreate,
    });

    const createResult = await WorkspacesHelper.create(
      [
        toCreate,
      ],
      Cookie,
    );

    const workspaceId = createResult.data.success[0]?.id;
    if (!workspaceId) {
      throw new Error("WorkspaceId not defined");
    }

    const { workspaces } = await WorkspacesHelper.get(Cookie);

    const workspace = workspaces.find((w) => w.id === workspaceId);
    if (!workspace) {
      throw new Error("Workspace not found in response");
    }

    const settingsFromDb =
      await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

    WorkspacesNotesSettingsHelper.expectToMatch(
      settingsToCreate,
      workspace.settings,
    );
    WorkspacesNotesSettingsHelper.expectToMatch(
      settingsToCreate,
      settingsFromDb,
    );
  });
});
