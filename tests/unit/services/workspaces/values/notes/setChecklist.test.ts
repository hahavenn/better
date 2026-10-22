import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import setChecklist from "~~/server/services/workspaces/values/notes/__setChecklist.js";

const {
  notesRepositoryMock,
  notesValuesRepositoryMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  notesRepositoryMock: {
    setChecklist: vi.fn(),
  },
  notesValuesRepositoryMock: {
    runResetCompleteByNoteIdsTransaction: vi.fn(),
  },
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("notes service setChecklist", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.setChecklist.mockResolvedValue({
      data: {
        success: true,
      },
    });
    notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        data: {
          success: true,
        },
      },
    );
  });

  it("passes selected mixed updates and resets only disabled note values", async () => {
    const mode = {
      type: "selected" as const,
      updates: [
        {
          enabled: true,
          id: "enabled-note-id",
        },
        {
          enabled: false,
          id: "disabled-note-id",
        },
      ],
    };

    await setChecklist("workspace-id", mode);

    const call = notesRepositoryMock.setChecklist.mock.calls[0];
    expect(call?.[0]).toBe("workspace-id");
    expect(call?.[1]).toEqual(mode);
    expect(call?.[2]).toMatch(ISO_DATETIME_REGEX);

    const tx = {};
    await call?.[3](tx, [
      "disabled-note-id",
    ]);

    expect(
      notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction,
    ).toHaveBeenCalledWith(
      tx,
      [
        "disabled-note-id",
      ],
      call?.[2],
    );
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", call?.[2]);
  });

  it.each([
    true,
    false,
  ])("passes explicit all enabled=%s", async (enabled) => {
    const mode = {
      enabled,
      type: "all" as const,
    };

    await setChecklist("workspace-id", mode);

    expect(notesRepositoryMock.setChecklist).toHaveBeenCalledWith(
      "workspace-id",
      mode,
      expect.stringMatching(ISO_DATETIME_REGEX),
      expect.any(Function),
    );
  });

  it("throws a reset failure inside the repository transaction callback", async () => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Fatal",
    });
    notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        error,
      },
    );

    await setChecklist("workspace-id", {
      enabled: false,
      type: "all",
    });

    const callback = notesRepositoryMock.setChecklist.mock.calls[0]?.[3];
    await expect(
      callback?.({}, [
        "note-id",
      ]),
    ).rejects.toEqual(error);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).not.toHaveBeenCalled();
  });

  it("passes repository error through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    notesRepositoryMock.setChecklist.mockResolvedValue({
      error,
    });

    await expect(
      setChecklist("workspace-id", {
        enabled: true,
        type: "all",
      }),
    ).resolves.toEqual({
      error,
    });
  });
});
