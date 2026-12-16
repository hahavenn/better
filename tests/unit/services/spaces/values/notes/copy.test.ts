/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteWithItems } from "~~/server/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import copy from "~~/server/services/spaces/values/notes/__copy.js";

const { copyManyMock } = vi.hoisted(() => ({
  copyManyMock: vi.fn(),
}));

vi.mock("~~/server/services/spaces/values/notes/__copyMany.js", () => ({
  default: copyManyMock,
}));

const COPY = {
  afterId: null,
  canBeComplete: true,
  palette: null,
  createdAt: "2026-10-22T10:00:00.000Z",
  id: "copy-id",
  name: "Source note",
  updatedAt: "2026-10-22T10:00:00.000Z",
  items: [],
  spaceId: "target-space-id",
} as DbNoteWithItems;

describe("notes service copy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    copyManyMock.mockResolvedValue({
      data: [
        COPY,
      ],
    });
  });

  it("delegates one source id and returns the single copy", async () => {
    await expect(
      copy("source-note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      data: COPY,
    });
    expect(copyManyMock).toHaveBeenCalledWith(
      "source-space-id",
      [
        "source-note-id",
      ],
      "target-space-id",
    );
  });

  it("passes through non-membership-independent errors", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    copyManyMock.mockResolvedValue({
      error,
    });

    await expect(
      copy("source-note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      error,
    });
  });

  it("maps impossible missing membership to fatal", async () => {
    copyManyMock.mockResolvedValue({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      },
    });

    await expect(
      copy("source-note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });

  it("returns fatal when the bulk operation yields no copy", async () => {
    copyManyMock.mockResolvedValue({
      data: [],
    });

    await expect(
      copy("source-note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
