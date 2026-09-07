import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces/core.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/workspaces/__updateById.js";

const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

// A workspace type without registered settings. The type value is not part
// of the current WORKSPACE_TYPES enum, so a widening cast is required
const TYPE_WITHOUT_SETTINGS = "type-without-settings" as DbWorkspace["type"];

const { NotesSettingsRepositoryMock, workspacesRepositoryMock } = vi.hoisted(
  () => ({
    NotesSettingsRepositoryMock: {
      runUpdateByWorkspaceIdTransaction: vi.fn(),
    },
    workspacesRepositoryMock: {
      updateById: vi.fn(),
    },
  }),
);

vi.mock("~~/server/repositories/workspaces/settings/_.js", async () => {
  const { WORKSPACE_TYPES } = await import(
    "~~/shared/constants/workspaces/types.js"
  );

  return {
    default: {
      [WORKSPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
    },
  };
});

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("workspaces service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("sets updatedAt when it is not provided and doesn't update settings", async () => {
    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await updateById(
      "workspace-id",
      {
        name: "new name",
      },
      "notes",
    );

    const toUpdate = workspacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | WorkspaceDataToUpdate
      | undefined;
    expect(toUpdate?.name).toBe("new name");
    expect(toUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // No settings update callback when no settings fields are provided
    expect(
      workspacesRepositoryMock.updateById.mock.calls[0]?.[2],
    ).toBeUndefined();
    expect(
      NotesSettingsRepositoryMock.runUpdateByWorkspaceIdTransaction,
    ).not.toHaveBeenCalled();

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("keeps provided updatedAt", async () => {
    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await updateById(
      "workspace-id",
      {
        name: "new name",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      "notes",
    );

    const toUpdate = workspacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | WorkspaceDataToUpdate
      | undefined;
    expect(toUpdate?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("updates settings via settings repository within the same transaction", async () => {
    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    const tx = {
      tx: true,
    };

    const result = await updateById(
      "workspace-id",
      {
        settings: {
          progressBar: true,
        },
      },
      "notes",
    );

    // Settings are not passed to the workspaces repository
    const toUpdate = workspacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | WorkspaceDataToUpdate
      | undefined;
    expect(toUpdate?.settings).toBeUndefined();
    expect(toUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // Settings update callback is passed and calls the settings repository
    // with the transaction
    const runSettingsUpdate =
      workspacesRepositoryMock.updateById.mock.calls[0]?.[2];
    expect(runSettingsUpdate).toBeTypeOf("function");
    await (runSettingsUpdate as (tx: unknown) => Promise<unknown>)(tx);
    expect(
      NotesSettingsRepositoryMock.runUpdateByWorkspaceIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", {
      progressBar: true,
    });

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("passes no settings update callback for workspace type without settings", async () => {
    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await updateById(
      "workspace-id",
      {
        name: "new name",
        settings: {
          progressBar: true,
        },
      },
      TYPE_WITHOUT_SETTINGS,
    );

    const toUpdate = workspacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | WorkspaceDataToUpdate
      | undefined;
    expect(toUpdate?.name).toBe("new name");
    expect(toUpdate?.settings).toBeUndefined();
    expect(
      workspacesRepositoryMock.updateById.mock.calls[0]?.[2],
    ).toBeUndefined();
    expect(
      NotesSettingsRepositoryMock.runUpdateByWorkspaceIdTransaction,
    ).not.toHaveBeenCalled();
  });

  it("returns repository error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    workspacesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById(
      "workspace-id",
      {
        name: "new name",
      },
      "notes",
    );

    expect(result).toEqual({
      error,
    });
  });
});
