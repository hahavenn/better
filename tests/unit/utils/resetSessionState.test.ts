/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  recordingsResetMock,
  contextResetMock,
  uploadsResetMock,
  previewsResetMock,
  noteUploadsResetMock,
  creationResetMock,
  notesUiResetMock,
  passwordsResetMock,
  selectionResetMock,
  userSettingsResetMock,
  spacesResetMock,
  tutorialOfferClearMock,
  avatarResetMock,
  profileResetMock,
} = vi.hoisted(() => ({
  recordingsResetMock: vi.fn(),
  contextResetMock: vi.fn(),
  uploadsResetMock: vi.fn(),
  previewsResetMock: vi.fn(),
  noteUploadsResetMock: vi.fn(),
  creationResetMock: vi.fn(),
  notesUiResetMock: vi.fn(),
  passwordsResetMock: vi.fn(),
  selectionResetMock: vi.fn(),
  userSettingsResetMock: vi.fn(),
  spacesResetMock: vi.fn(),
  tutorialOfferClearMock: vi.fn(),
  avatarResetMock: vi.fn(),
  profileResetMock: vi.fn(),
}));

vi.mock("~~/app/stores/contextMode.js", () => ({
  default: () => ({
    reset: contextResetMock,
  }),
}));

vi.mock("~~/app/utils/spaces/tutorialOffer.js", () => ({
  default: {
    clear: tutorialOfferClearMock,
  },
}));

vi.mock("~~/app/stores/profile/avatar.js", () => ({
  default: () => ({
    reset: avatarResetMock,
  }),
}));

vi.mock("~~/app/stores/profile/draft.js", () => ({
  default: () => ({
    reset: profileResetMock,
  }),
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

vi.mock("~~/app/stores/spaces/values/passwords/ui.js", () => ({
  default: () => ({
    reset: passwordsResetMock,
  }),
}));

vi.mock("~~/app/stores/spaces/values/notes/ui.js", () => ({
  default: () => ({
    reset: notesUiResetMock,
  }),
}));

vi.mock("~~/app/stores/uploads/index.js", () => ({
  default: () => ({
    reset: uploadsResetMock,
  }),
}));
vi.mock("~~/app/stores/previews/index.js", () => ({
  default: () => ({
    reset: previewsResetMock,
  }),
}));
vi.mock("~~/app/stores/spaces/values/notes/uploads.js", () => ({
  default: () => ({
    reset: noteUploadsResetMock,
  }),
}));

vi.mock("~~/app/stores/spaces/values/notes/recordings/index.js", () => ({
  default: () => ({
    reset: recordingsResetMock,
  }),
}));

import resetSessionState from "~~/app/utils/user/resetSessionState.js";

describe("resetSessionState", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resets every store owned by the current user session", {
    tags: [
      "profile",
      "space/passwords",
    ],
  }, () => {
    resetSessionState();
    expect(recordingsResetMock).toHaveBeenCalledOnce();
    expect(recordingsResetMock.mock.invocationCallOrder[0]).toBeLessThan(
      uploadsResetMock.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(contextResetMock).toHaveBeenCalledOnce();
    expect(uploadsResetMock).toHaveBeenCalledOnce();
    expect(previewsResetMock).toHaveBeenCalledOnce();
    expect(noteUploadsResetMock).toHaveBeenCalledOnce();

    expect(creationResetMock).toHaveBeenCalledTimes(1);
    expect(notesUiResetMock).toHaveBeenCalledTimes(1);
    expect(passwordsResetMock).toHaveBeenCalledOnce();
    expect(selectionResetMock).toHaveBeenCalledTimes(1);
    expect(userSettingsResetMock).toHaveBeenCalledTimes(1);
    expect(spacesResetMock).toHaveBeenCalledTimes(1);
    expect(tutorialOfferClearMock).toHaveBeenCalledTimes(1);
    expect(profileResetMock).toHaveBeenCalledOnce();
    expect(avatarResetMock).toHaveBeenCalledOnce();
  });
});
