import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

describe(`${WORKSPACES_ENDPOINTS.CREATE} (notes settings)`, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    user = u;
    Cookie = c;
  });

  describe("progressBar", () => {
    it("should create notes settings row with provided progressBar", async ({
      expect,
    }) => {
      const settingsToCreate = WorkspacesNotesSettingsHelper.createBaseData({
        progressBar: true,
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const workspaceId = data.success[0]?.id;
      if (!workspaceId) {
        throw new Error("WorkspaceId not defined");
      }

      const settings =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create workspace with incorrect progressBar", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          progressBar: "_incorrect_type",
        },
      };

      const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace progressBar must be boolean");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("defaultExpanded", () => {
    it("should create notes settings row with provided defaultExpanded", async ({
      expect,
    }) => {
      const settingsToCreate = WorkspacesNotesSettingsHelper.createBaseData({
        defaultExpanded: false,
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const workspaceId = data.success[0]?.id;
      if (!workspaceId) {
        throw new Error("WorkspaceId not defined");
      }

      const settings =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create workspace with incorrect defaultExpanded", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          progressBar: true,
          defaultExpanded: "_incorrect_type",
        },
      };

      const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Workspace defaultExpanded must be boolean",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("deleteWithoutConfirm", () => {
    it("should create notes settings row with provided deleteWithoutConfirm", async ({
      expect,
    }) => {
      const settingsToCreate = WorkspacesNotesSettingsHelper.createBaseData({
        deleteWithoutConfirm: true,
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const workspaceId = data.success[0]?.id;
      if (!workspaceId) {
        throw new Error("WorkspaceId not defined");
      }

      const settings =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create workspace with incorrect deleteWithoutConfirm", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          progressBar: true,
          defaultExpanded: true,
          deleteWithoutConfirm: "_incorrect_type",
        },
      };

      const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Workspace deleteWithoutConfirm must be boolean",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("other", () => {
    it("shouldn't create notes workspace with null settings", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: null,
      };

      const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });
});
