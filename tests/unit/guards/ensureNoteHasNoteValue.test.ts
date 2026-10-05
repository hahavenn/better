import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureNoteHasNoteValue from "~~/server/guards/ensureNoteHasNoteValue.js";

const { createErrorMock, notesValuesServiceMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  notesValuesServiceMock: {
    getById: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
}));

vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesServiceMock,
  }),
);

describe("ensureNoteHasNoteValue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when noteValue belongs to the note", async () => {
    notesValuesServiceMock.getById.mockResolvedValue({
      data: {
        noteId: "note-id",
      },
    });

    await expect(
      ensureNoteHasNoteValue("note-value-id", "note-id"),
    ).resolves.toBeUndefined();

    expect(notesValuesServiceMock.getById).toHaveBeenCalledWith(
      "note-value-id",
      [
        "noteId",
      ],
    );
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 404 when noteValue belongs to another note", async () => {
    notesValuesServiceMock.getById.mockResolvedValue({
      data: {
        noteId: "another-note-id",
      },
    });

    await expect(
      ensureNoteHasNoteValue("note-value-id", "note-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "NoteValue not found",
    });
  });

  it("throws 404 when noteValue does not exist", async () => {
    notesValuesServiceMock.getById.mockResolvedValue({
      data: undefined,
    });

    await expect(
      ensureNoteHasNoteValue("note-value-id", "note-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "NoteValue not found",
    });
  });
});
