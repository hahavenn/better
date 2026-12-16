/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToCreate } from "~~/shared/types/spaces/values/notes/index.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/spaces/values/notes/__create.js";

const { notesRepositoryMock, spacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    create: vi.fn(),
  },
  spacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

const __createBaseNote = (
  overrides: Partial<NoteDataToCreate> = {},
): NoteDataToCreate =>
  ({
    afterId: null,
    canBeComplete: true,
    palette: null,
    createdAt: null,
    id: null,
    name: "note",
    tempId: "temp-note",
    updatedAt: null,
    items: [
      {
        complete: false,
        createdAt: null,
        id: null,
        noteId: null,
        tempId: "temp-item",
        file: null,
        fileId: null,
        type: "text",
        updatedAt: null,
        value: "value",
      },
    ],
    spaceId: "space-id",
    ...overrides,
  }) as NoteDataToCreate;

describe("notes service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates prepared notes and returns ids mapped to tempIds on success", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await create(
      [
        __createBaseNote({
          tempId: "temp-1",
        }),
        __createBaseNote({
          tempId: "temp-2",
        }),
      ],
      "space-id",
    );

    const created = notesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created).toHaveLength(2);

    for (const note of created ?? []) {
      expect(note.id).toMatch(UUID_V4_REGEX);
      expect("tempId" in note).toBe(false);
      expect(note.createdAt).toMatch(ISO_DATETIME_REGEX);
      expect(note.updatedAt).toBe(note.createdAt);

      // Items are prepared by NoteItemsService: generated ids and
      // noteId pointing to the created note
      expect(note.items).toHaveLength(1);
      expect(note.items[0]?.id).toMatch(UUID_V4_REGEX);
      expect(note.items[0]?.noteId).toBe(note.id);
      expect(note.items[0]?.createdAt).toMatch(ISO_DATETIME_REGEX);
      expect(note.items[0]?.updatedAt).toBe(note.items[0]?.createdAt);
      expect("tempId" in (note.items[0] ?? {})).toBe(false);
    }

    // Server timestamps within one call are monotonic (strictly ascending)
    expect(
      Date.parse(created?.[1]?.createdAt ?? "") >
        Date.parse(created?.[0]?.createdAt ?? ""),
    ).toBe(true);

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
      ],
    });
  });

  it("keeps client-provided timestamps as is", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const createdAt = "2026-01-01T00:00:00.000Z";
    const updatedAt = "2026-01-02T00:00:00.000Z";

    await create(
      [
        __createBaseNote({
          createdAt,
          updatedAt,
        }),
      ],
      "space-id",
    );

    const created = notesRepositoryMock.create.mock.calls[0]?.[0]?.[0];
    expect(created?.createdAt).toBe(createdAt);
    expect(created?.updatedAt).toBe(updatedAt);
  });

  it("cascades the last created note updatedAt to the parent space", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await create(
      [
        __createBaseNote(),
      ],
      "space-id",
    );

    const cascade = notesRepositoryMock.create.mock.calls[0]?.[1];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof spacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const created = notesRepositoryMock.create.mock.calls[0]?.[0];
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledTimes(
      1,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      created?.[0]?.updatedAt,
    );
  });

  it("does not cascade when there is nothing to create", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await create([], "space-id");

    expect(notesRepositoryMock.create).toHaveBeenCalledWith([], undefined);
  });

  it("returns repository error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.create.mockResolvedValue({
      error,
    });

    const result = await create(
      [
        __createBaseNote(),
      ],
      "space-id",
    );

    expect(result).toEqual({
      error,
    });
  });
});
