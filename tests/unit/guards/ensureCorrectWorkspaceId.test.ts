import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";

const { createErrorMock, getRouterParamMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  getRouterParamMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
  getRouterParam: getRouterParamMock,
}));

type Event = Parameters<typeof ensureCorrectWorkspaceId>[0];

const WORKSPACE_ID_PARAM = "workspaceId";
const VALID_WORKSPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("ensureCorrectWorkspaceId", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validated workspace id", () => {
    getRouterParamMock.mockReturnValue(VALID_WORKSPACE_ID);

    const result = ensureCorrectWorkspaceId(event);

    expect(result).toBe(VALID_WORKSPACE_ID);
    expect(getRouterParamMock).toHaveBeenCalledWith(event, WORKSPACE_ID_PARAM);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 400 with validator error message for invalid id", () => {
    getRouterParamMock.mockReturnValue("not-a-uuid");

    expect(() => ensureCorrectWorkspaceId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Workspace's id must be uuid v4 string",
    });
  });

  it("throws 400 when router param is missing", () => {
    getRouterParamMock.mockReturnValue(undefined);

    expect(() => ensureCorrectWorkspaceId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Workspace's id must be uuid v4 string",
    });
  });
});
