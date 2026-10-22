import { beforeAll, describe, expect as expectResult, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

describe(NOTES_ENDPOINTS.SET_CHECKLIST_MANY.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const registration = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    Cookie = registration.Cookie;
    userId = registration.user.id;
  });

  describe("canBeComplete", () => {
    it("applies mixed selected updates and resets only disabled values", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const enabledId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: false,
      });
      const disabledId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
      });
      const preservedId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: true,
      });
      const disabledValueId = await NotesValuesHelper.createOne(
        workspaceId,
        disabledId,
        Cookie,
        {
          complete: true,
        },
      );
      const preservedValueId = await NotesValuesHelper.createOne(
        workspaceId,
        preservedId,
        Cookie,
        {
          complete: true,
        },
      );

      const response = await NotesHelper.setChecklist(
        workspaceId,
        [
          {
            enabled: true,
            id: enabledId,
          },
          {
            enabled: false,
            id: disabledId,
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      const enabled = await NotesHelper.getByIdFromDb(enabledId);
      const disabled = await NotesHelper.getByIdFromDb(disabledId);
      const preserved = await NotesHelper.getByIdFromDb(preservedId);
      const disabledValue =
        await NotesValuesHelper.getByIdFromDb(disabledValueId);
      const preservedValue =
        await NotesValuesHelper.getByIdFromDb(preservedValueId);
      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(enabled.canBeComplete).toBe(true);
      expect(disabled.canBeComplete).toBe(false);
      expect(disabledValue.complete).toBe(false);
      expect(preserved.canBeComplete).toBe(true);
      expect(preservedValue.complete).toBe(true);
      expect(enabled.updatedAt).toBe(disabled.updatedAt);
      expect(disabledValue.updatedAt).toBe(disabled.updatedAt);
      expect(workspace.updatedAt).toBe(disabled.updatedAt);
    });

    it.each([
      true,
      false,
    ])("sets every note with explicit all enabled=%s", async (enabled) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: !enabled,
      });
      const secondId = await NotesHelper.createOne(workspaceId, Cookie, {
        canBeComplete: !enabled,
      });

      const response = await NotesHelper.setChecklist(
        workspaceId,
        null,
        Cookie,
        enabled,
      );

      expectResult(response.status).toBe(204);
      expectResult(
        (await NotesHelper.getByIdFromDb(firstId)).canBeComplete,
      ).toBe(enabled);
      expectResult(
        (await NotesHelper.getByIdFromDb(secondId)).canBeComplete,
      ).toBe(enabled);
    });

    it("does not touch an empty workspace in all-mode", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const before = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await NotesHelper.setChecklist(
        workspaceId,
        null,
        Cookie,
        true,
      );

      expect(response.status).toBe(204);
      expect(await WorkspacesHelper.getByIdFromDb(workspaceId)).toStrictEqual(
        before,
      );
    });
  });

  describe("auth", () => {
    it("fails without auth", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY(workspaceId),
        {
          body: JSON.stringify([
            {
              enabled: true,
              id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
            },
          ]),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
    });

    it("hides a workspace owned by another user", async ({ expect }) => {
      const otherRegistration = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const workspaceId = await WorkspacesHelper.notes.createOne(
        otherRegistration.Cookie,
        otherRegistration.user.id,
      );

      const response = await NotesHelper.setChecklist(
        workspaceId,
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
    });

    it("rolls back when one selected note belongs to another workspace", async ({
      expect,
    }) => {
      const firstWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const secondWorkspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const firstId = await NotesHelper.createOne(firstWorkspaceId, Cookie, {
        canBeComplete: false,
      });
      const foreignId = await NotesHelper.createOne(secondWorkspaceId, Cookie, {
        canBeComplete: false,
      });

      const response = await NotesHelper.setChecklist(
        firstWorkspaceId,
        [
          {
            enabled: true,
            id: firstId,
          },
          {
            enabled: true,
            id: foreignId,
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect((await NotesHelper.getByIdFromDb(firstId)).canBeComplete).toBe(
        false,
      );
      expect((await NotesHelper.getByIdFromDb(foreignId)).canBeComplete).toBe(
        false,
      );
    });

    it("rejects a missing selected note", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await NotesHelper.setChecklist(
        workspaceId,
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
    });
  });

  describe("other", () => {
    it.each([
      [
        "missing mode",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("workspace-id"),
        undefined,
      ],
      [
        "empty selected body",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("workspace-id"),
        [],
      ],
      [
        "null selected body",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("workspace-id"),
        null,
      ],
      [
        "object selected body",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("workspace-id"),
        {},
      ],
      [
        "duplicate selected ids",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("workspace-id"),
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
          {
            enabled: false,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
      ],
      [
        "selected body plus all query",
        NOTES_ENDPOINTS.SET_CHECKLIST_ALL("workspace-id", true),
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
      ],
      [
        "unknown all query",
        "/api/workspaces/workspace-id/notes/checklist?checklistAll=true&enabled=true&unknown=1",
        undefined,
      ],
      [
        "repeated all query",
        "/api/workspaces/workspace-id/notes/checklist?checklistAll=true&enabled=true&enabled=false",
        undefined,
      ],
    ])("rejects %s", async (_name, endpoint, body) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const resolvedEndpoint = endpoint.replace("workspace-id", workspaceId);

      const response = await ApiHelper.fetch(resolvedEndpoint, {
        ...(body === undefined
          ? {}
          : {
              body: JSON.stringify(body),
            }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expectResult(response.status).toBe(400);
    });
  });
});
