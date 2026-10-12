import { beforeEach, describe, expect, it, vi } from "vitest";

const { userSettingsResetMock, workspacesResetMock } = vi.hoisted(() => ({
  userSettingsResetMock: vi.fn(),
  workspacesResetMock: vi.fn(),
}));

vi.mock("~~/app/stores/userSettings/index.js", () => ({
  default: () => ({
    reset: userSettingsResetMock,
  }),
}));

vi.mock("~~/app/stores/workspaces/index.js", () => ({
  default: () => ({
    reset: workspacesResetMock,
  }),
}));

import resetSessionState from "~~/app/utils/user/resetSessionState.js";

describe("resetSessionState", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resets every store owned by the current user session", () => {
    resetSessionState();

    expect(userSettingsResetMock).toHaveBeenCalledTimes(1);
    expect(workspacesResetMock).toHaveBeenCalledTimes(1);
  });
});
