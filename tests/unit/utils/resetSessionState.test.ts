import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  creationResetMock,
  notesUiResetMock,
  selectionResetMock,
  userSettingsResetMock,
  spacesResetMock,
  tutorialOfferClearMock,
} = vi.hoisted(() => ({
  creationResetMock: vi.fn(),
  notesUiResetMock: vi.fn(),
  selectionResetMock: vi.fn(),
  userSettingsResetMock: vi.fn(),
  spacesResetMock: vi.fn(),
  tutorialOfferClearMock: vi.fn(),
}));

vi.mock("~~/app/utils/spaces/tutorialOffer.js", () => ({
  default: {
    clear: tutorialOfferClearMock,
  },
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

vi.mock("~~/app/stores/spaces/index.js", () => ({
  default: () => ({
    reset: spacesResetMock,
  }),
}));

vi.mock("~~/app/stores/spaces/creation.js", () => ({
  default: () => ({
    reset: creationResetMock,
  }),
}));

vi.mock("~~/app/stores/spaces/values/notes/ui.js", () => ({
  default: () => ({
    reset: notesUiResetMock,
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
    expect(notesUiResetMock).toHaveBeenCalledTimes(1);
    expect(selectionResetMock).toHaveBeenCalledTimes(1);
    expect(userSettingsResetMock).toHaveBeenCalledTimes(1);
    expect(spacesResetMock).toHaveBeenCalledTimes(1);
    expect(tutorialOfferClearMock).toHaveBeenCalledTimes(1);
  });
});
