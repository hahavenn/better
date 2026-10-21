import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  creationResetMock,
  selectionResetMock,
  userSettingsResetMock,
  workspacesResetMock,
} = vi.hoisted(() => ({
  creationResetMock: vi.fn(),
  selectionResetMock: vi.fn(),
  userSettingsResetMock: vi.fn(),
  workspacesResetMock: vi.fn(),
}));

vi.mock("~~/app/stores/selection/index.js", () => ({
  default: () => ({
    reset: selectionResetMock,
  }),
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

vi.mock("~~/app/stores/workspaces/creation.js", () => ({
  default: () => ({
    reset: creationResetMock,
  }),
}));

import resetSessionState from "~~/app/utils/user/resetSessionState.js";

describe("resetSessionState", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resets every store owned by the current user session", () => {
    resetSessionState();

    expect(creationResetMock).toHaveBeenCalledTimes(1);
    expect(selectionResetMock).toHaveBeenCalledTimes(1);
    expect(userSettingsResetMock).toHaveBeenCalledTimes(1);
    expect(workspacesResetMock).toHaveBeenCalledTimes(1);
  });
});
