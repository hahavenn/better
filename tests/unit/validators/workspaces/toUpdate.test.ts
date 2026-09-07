import { describe, expect, it } from "vitest";

import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

const WORKSPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";
const OTHER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";

describe("WorkspacesValidator.toUpdate", () => {
  it("returns validated data for correct workspace to update", () => {
    const toUpdate = {
      name: "Updated name",
    };

    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, toUpdate, "notes"),
    ).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating all updatable fields", () => {
    const toUpdate = {
      afterId: null,
      description: "Updated description",
      name: "Updated name",
      settings: {
        progressBar: true,
      },
      updatedAt: "2026-09-01T00:00:00.000Z",
    };

    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, toUpdate, "notes"),
    ).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns first schema issue message for invalid data", () => {
    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          settings: {
            progressBar: "yes",
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields inside settings (strict schema)", () => {
    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          settings: {
            unknown: "field",
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when settings is null for a type with settings", () => {
    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          settings: null,
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          unknown: "field",
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty update data", () => {
    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, {}, "notes"),
    ).toStrictEqual({
      error: "No data to update",
    });
  });

  it("returns error when afterId equals workspaceId itself", () => {
    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          afterId: WORKSPACE_ID,
        },
        "notes",
      ),
    ).toStrictEqual({
      error: "Workspace's after id can't be same as workspaceId itself",
    });
  });

  it("allows afterId different from workspaceId", () => {
    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          afterId: OTHER_ID,
        },
        "notes",
      ),
    ).toStrictEqual({
      data: {
        afterId: OTHER_ID,
      },
    });
  });

  it("allows base fields update for a workspace type without settings map entry", () => {
    // A type may come from the database without a settings map entry —
    // it simply has no settings, base fields stay updatable
    const typeWithoutSettings = "kanban" as WorkspaceType;

    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          name: "Updated name",
        },
        typeWithoutSettings,
      ),
    ).toStrictEqual({
      data: {
        name: "Updated name",
      },
    });
  });

  it("returns error when settings is passed for a type without settings", () => {
    const typeWithoutSettings = "kanban" as WorkspaceType;

    expect(
      WorkspacesValidator.toUpdate(
        WORKSPACE_ID,
        {
          settings: {
            progressBar: true,
          },
        },
        typeWithoutSettings,
      ),
    ).toStrictEqual({
      error: "Workspace type has no settings",
    });
  });
});
