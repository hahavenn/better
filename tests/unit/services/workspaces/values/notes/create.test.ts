import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/workspaces/values/notes/__create.js";

const { notesRepositoryMock, workspacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    create: vi.fn(),
  },
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const __createBaseNote = (
  overrides: Partial<NoteDataToCreate> = {},
): NoteDataToCreate =>
  ({
    afterId: null,
    createdAt: null,
    id: null,
    name: "note",
    tempId: "temp-note",
    updatedAt: null,
    values: [
      {
        canBeComplete: true,
        complete: false,
        createdAt: null,
        id: null,
        noteId: null,
        tempId: "temp-value",
        type: "text",
        updatedAt: null,
        value: "value",
      },
    ],
    workspaceId: "workspace-id",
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
      "workspace-id",
    );

    const created = notesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created).toHaveLength(2);

    for (const note of created ?? []) {
      expect(note.id).toMatch(UUID_V4_REGEX);
      expect("tempId" in note).toBe(false);
      expect(note.createdAt).toMatch(ISO_DATETIME_REGEX);
      expect(note.updatedAt).toBe(note.createdAt);

      // Values are prepared by NotesValuesService: generated ids and
      // noteId pointing to the created note
      expect(note.values).toHaveLength(1);
      expect(note.values[0]?.id).toMatch(UUID_V4_REGEX);
      expect(note.values[0]?.noteId).toBe(note.id);
      expect(note.values[0]?.createdAt).toMatch(ISO_DATETIME_REGEX);
      expect(note.values[0]?.updatedAt).toBe(note.values[0]?.createdAt);
      expect("tempId" in (note.values[0] ?? {})).toBe(false);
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
      "workspace-id",
    );

    const created = notesRepositoryMock.create.mock.calls[0]?.[0]?.[0];
    expect(created?.createdAt).toBe(createdAt);
    expect(created?.updatedAt).toBe(updatedAt);
  });

  it("cascades the last created note updatedAt to the parent workspace", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await create(
      [
        __createBaseNote(),
      ],
      "workspace-id",
    );

    const cascade = notesRepositoryMock.create.mock.calls[0]?.[1];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof workspacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const created = notesRepositoryMock.create.mock.calls[0]?.[0];
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", created?.[0]?.updatedAt);
  });

  it("does not cascade when there is nothing to create", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await create([], "workspace-id");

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
      "workspace-id",
    );

    expect(result).toEqual({
      error,
    });
  });
});
