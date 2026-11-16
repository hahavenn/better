/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import setChecklist from "~~/server/services/spaces/values/notes/__setChecklist.js";

const { notesRepositoryMock, noteItemsRepositoryMock, spacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      setChecklist: vi.fn(),
    },
    noteItemsRepositoryMock: {
      runResetCompleteByNoteIdsTransaction: vi.fn(),
    },
    spacesRepositoryMock: {
      runTouchByIdTransaction: vi.fn(),
    },
  }));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: noteItemsRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

describe("notes service setChecklist", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.setChecklist.mockResolvedValue({
      data: {
        success: true,
      },
    });
    noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        data: {
          success: true,
        },
      },
    );
  });

  it("passes selected mixed updates and resets only disabled note items", async () => {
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

    await setChecklist("space-id", mode);

    const call = notesRepositoryMock.setChecklist.mock.calls[0];
    expect(call?.[0]).toBe("space-id");
    expect(call?.[1]).toEqual(mode);
    expect(call?.[2]).toMatch(ISO_DATETIME_REGEX);

    const tx = {};
    await call?.[3](tx, [
      "disabled-note-id",
    ]);

    expect(
      noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction,
    ).toHaveBeenCalledWith(
      tx,
      [
        "disabled-note-id",
      ],
      call?.[2],
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      call?.[2],
    );
  });

  it.each([
    true,
    false,
  ])("passes explicit all enabled=%s", async (enabled) => {
    const mode = {
      enabled,
      type: "all" as const,
    };

    await setChecklist("space-id", mode);

    expect(notesRepositoryMock.setChecklist).toHaveBeenCalledWith(
      "space-id",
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
    noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        error,
      },
    );

    await setChecklist("space-id", {
      enabled: false,
      type: "all",
    });

    const callback = notesRepositoryMock.setChecklist.mock.calls[0]?.[3];
    await expect(
      callback?.({}, [
        "note-id",
      ]),
    ).rejects.toEqual(error);
    expect(spacesRepositoryMock.runTouchByIdTransaction).not.toHaveBeenCalled();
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
      setChecklist("space-id", {
        enabled: true,
        type: "all",
      }),
    ).resolves.toEqual({
      error,
    });
  });
});
