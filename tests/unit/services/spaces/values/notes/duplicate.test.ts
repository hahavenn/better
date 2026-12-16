/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteWithItems } from "~~/server/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicate from "~~/server/services/spaces/values/notes/__duplicate.js";

const { duplicateManyMock } = vi.hoisted(() => ({
  duplicateManyMock: vi.fn(),
}));

vi.mock("~~/server/services/spaces/values/notes/__duplicateMany.js", () => ({
  default: duplicateManyMock,
}));

const DUPLICATE = {
  afterId: null,
  canBeComplete: true,
  palette: null,
  createdAt: "2026-10-22T10:00:00.000Z",
  id: "duplicate-id",
  name: "Note",
  updatedAt: "2026-10-22T10:00:00.000Z",
  items: [],
  spaceId: "space-id",
} as DbNoteWithItems;

describe("notes service duplicate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates one id and returns the created duplicate", async () => {
    duplicateManyMock.mockResolvedValue({
      data: [
        DUPLICATE,
      ],
    });

    const result = await duplicate("original-id", "space-id");

    expect(duplicateManyMock).toHaveBeenCalledWith("space-id", [
      "original-id",
    ]);
    expect(result).toEqual({
      data: DUPLICATE,
    });
  });

  it("passes non-not-found errors through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    duplicateManyMock.mockResolvedValue({
      error,
    });

    await expect(duplicate("original-id", "space-id")).resolves.toEqual({
      error,
    });
  });

  it("preserves the established fatal result when the note is not found", async () => {
    duplicateManyMock.mockResolvedValue({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      },
    });

    await expect(duplicate("original-id", "space-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });

  it("returns fatal when the bulk operation returns no duplicate", async () => {
    duplicateManyMock.mockResolvedValue({
      data: [],
    });

    await expect(duplicate("original-id", "space-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
