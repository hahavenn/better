import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteValueDataToCreate } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/spaces/values/notes/values/notesValues/__create.js";

const { notesRepositoryMock, notesValuesRepositoryMock, spacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      runTouchByIdsTransaction: vi.fn(),
    },
    notesValuesRepositoryMock: {
      create: vi.fn(),
    },
    spacesRepositoryMock: {
      runTouchByIdTransaction: vi.fn(),
    },
  }));

vi.mock(
  "~~/server/repositories/spaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

const __createBaseNoteValue = (
  overrides: Partial<NoteValueDataToCreate> = {},
): NoteValueDataToCreate =>
  ({
    complete: false,
    createdAt: null,
    id: null,
    noteId: "note-id",
    tempId: "temp-value",
    type: "text",
    updatedAt: null,
    value: "value",
    ...overrides,
  }) as NoteValueDataToCreate;

describe("notesValues service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns created ids mapped to tempIds on success", async () => {
    notesValuesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await create(
      [
        __createBaseNoteValue({
          tempId: "temp-1",
        }),
        __createBaseNoteValue({
          tempId: "temp-2",
        }),
        __createBaseNoteValue({
          tempId: undefined,
        }),
      ],
      "space-id",
    );

    const created = notesValuesRepositoryMock.create.mock.calls[0]?.[0];
    expect(result).toEqual({
      success: [
        {
          id: created?.[0]?.id,
          tempId: "temp-1",
        },
        {
          id: created?.[1]?.id,
          tempId: "temp-2",
        },
        {
          id: created?.[2]?.id,
          tempId: undefined,
        },
      ],
    });

    for (const noteValue of created ?? []) {
      expect(noteValue.createdAt).toMatch(ISO_DATETIME_REGEX);
      expect(noteValue.updatedAt).toBe(noteValue.createdAt);
    }

    // Server timestamps within one call are monotonic (strictly ascending)
    expect(
      Date.parse(created?.[1]?.createdAt ?? "") >
        Date.parse(created?.[0]?.createdAt ?? ""),
    ).toBe(true);
  });

  it("keeps client-provided timestamps as is", async () => {
    notesValuesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const createdAt = "2026-01-01T00:00:00.000Z";
    const updatedAt = "2026-01-02T00:00:00.000Z";

    await create(
      [
        __createBaseNoteValue({
          createdAt,
          updatedAt,
        }),
      ],
      "space-id",
    );

    const created = notesValuesRepositoryMock.create.mock.calls[0]?.[0]?.[0];
    expect(created?.createdAt).toBe(createdAt);
    expect(created?.updatedAt).toBe(updatedAt);
  });

  it("cascades the last created note value updatedAt to the parent note(s) and space", async () => {
    notesValuesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await create(
      [
        __createBaseNoteValue(),
        __createBaseNoteValue({
          noteId: "another-note-id",
        }),
      ],
      "space-id",
    );

    const cascade = notesValuesRepositoryMock.create.mock.calls[0]?.[1];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof spacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const created = notesValuesRepositoryMock.create.mock.calls[0]?.[0];
    expect(notesRepositoryMock.runTouchByIdsTransaction).toHaveBeenCalledTimes(
      1,
    );
    expect(notesRepositoryMock.runTouchByIdsTransaction).toHaveBeenCalledWith(
      tx,
      [
        "note-id",
        "another-note-id",
      ],
      created?.[1]?.updatedAt,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledTimes(
      1,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      created?.[1]?.updatedAt,
    );
  });

  it("does not cascade when there is nothing to create", async () => {
    notesValuesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await create([], "space-id");

    expect(notesValuesRepositoryMock.create).toHaveBeenCalledWith(
      [],
      undefined,
    );
  });

  it("returns repository error as is and does not build success result", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesValuesRepositoryMock.create.mockResolvedValue({
      error,
    });

    const result = await create(
      [
        __createBaseNoteValue(),
      ],
      "space-id",
    );

    expect(result).toEqual({
      error,
    });
  });
});
