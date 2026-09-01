import { beforeEach, describe, expect, it, vi } from "vitest";

import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/workspaces/__create.js";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const { workspacesRepositoryMock } = vi.hoisted(() => ({
  workspacesRepositoryMock: {
    create: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const __createBaseWorkspace = (
  overrides: Partial<WorkspaceDataToCreate> = {},
): WorkspaceDataToCreate =>
  ({
    afterId: null,
    createdAt: null,
    description: null,
    id: null,
    name: "workspace",
    progressBar: false,
    tempId: "temp-workspace",
    type: WORKSPACE_TYPES.NOTES,
    updatedAt: null,
    userId: "user-id",
    values: [],
    ...overrides,
  }) as WorkspaceDataToCreate;

describe("workspaces service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    workspacesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("creates workspace with generated id and default timestamps", async () => {
    const result = await create([
      __createBaseWorkspace(),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.id).toMatch(UUID_V4_REGEX);
    expect(created?.afterId).toBeNull();
    expect(created?.name).toBe("workspace");
    expect(created?.userId).toBe("user-id");
    expect(created?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(created?.updatedAt).toBe(created?.createdAt);

    expect(result).toEqual({
      failed: [],
      success: [
        {
          id: created?.id,
          tempId: "temp-workspace",
        },
      ],
    });
  });

  it("reuses provided createdAt for updatedAt", async () => {
    await create([
      __createBaseWorkspace({
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(created?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("maps workspace values with generated workspaceId", async () => {
    await create([
      __createBaseWorkspace({
        values: [
          {
            afterId: null,
            id: null,
            name: null,
            values: [],
            workspaceId: null,
          },
        ],
      }),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.values).toEqual([
      {
        afterId: null,
        id: null,
        name: null,
        values: [],
        workspaceId: created?.id,
      },
    ]);
  });

  it("keeps afterId when workspace with afterId exists", async () => {
    workspacesRepositoryMock.getById.mockResolvedValue({
      data: {
        id: "existing-id",
      },
    });

    await create([
      __createBaseWorkspace({
        afterId: "existing-id",
      }),
    ]);

    expect(workspacesRepositoryMock.getById).toHaveBeenCalledWith(
      "existing-id",
      [
        "id",
      ],
    );

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.afterId).toBe("existing-id");
  });

  it("falls back to null for the first workspace and to the previous created workspace id for subsequent ones when afterId doesn't exist", async () => {
    workspacesRepositoryMock.getById.mockResolvedValue({
      data: undefined,
    });

    const result = await create([
      __createBaseWorkspace({
        afterId: "missing-1",
        tempId: "temp-1",
      }),
      __createBaseWorkspace({
        afterId: "missing-2",
        tempId: "temp-2",
      }),
    ]);

    expect(workspacesRepositoryMock.getById).toHaveBeenCalledTimes(2);

    const firstCreated = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    const secondCreated = workspacesRepositoryMock.create.mock.calls[1]?.[0];
    expect(firstCreated?.afterId).toBeNull();
    expect(secondCreated?.afterId).toBe(firstCreated?.id);

    expect(result.success).toEqual([
      {
        id: firstCreated?.id,
        tempId: "temp-1",
      },
      {
        id: secondCreated?.id,
        tempId: "temp-2",
      },
    ]);
    expect(result.failed).toEqual([]);
  });

  it("collects failed workspaces and continues creating the rest", async () => {
    workspacesRepositoryMock.create
      .mockResolvedValueOnce({
        error: {
          code: CustomError.codes.FATAL,
          message: "Fatal",
        },
      })
      .mockResolvedValue({
        data: {
          success: true,
        },
      });

    const result = await create([
      __createBaseWorkspace({
        tempId: "temp-1",
      }),
      __createBaseWorkspace({
        tempId: "temp-2",
      }),
    ]);

    expect(workspacesRepositoryMock.create).toHaveBeenCalledTimes(2);
    expect(result.failed).toEqual([
      {
        reason: "Fatal",
        tempId: "temp-1",
      },
    ]);
    expect(result.success).toHaveLength(1);
    expect(result.success[0]?.tempId).toBe("temp-2");
  });
});
