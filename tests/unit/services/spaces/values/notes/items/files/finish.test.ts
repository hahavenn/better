/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createTask from "~~/tests/helpers/uploads/__createTask.js";

import operation from "~~/server/services/spaces/values/notes/items/files/__finish.js";

const mocks = vi.hoisted(() => ({
  files: {
    create: vi.fn(),
    list: vi.fn(),
    finish: vi.fn(),
  },
  notes: {
    list: vi.fn(),
    runCreateTransaction: vi.fn(),
  },
}));
vi.mock("~~/server/services/files/index.js", () => ({
  default: mocks.files,
}));
vi.mock(
  "~~/server/repositories/spaces/values/notes/items/files/index.js",
  () => ({
    default: mocks.notes,
  }),
);
const ERROR = {
  code: CustomError.codes.RETRY,
  message: "retry",
};
const task = createTask();
const binding = {
  expectedFileId: null,
  replaceItemId: null,
  uploadId: task.id,
  itemId: "item",
  noteId: "note",
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.files.create.mockResolvedValue({
    data: [
      task,
    ],
  });
  mocks.files.list.mockResolvedValue({
    data: [
      task,
    ],
  });
  mocks.files.finish.mockResolvedValue({
    data: {
      fileId: task.id,
    },
  });
  mocks.notes.list.mockResolvedValue({
    data: [
      {
        binding,
        spaceId: "current-space",
      },
    ],
  });
});

describe("NoteFilesService.finish", () => {
  it("checks access first and returns the binding after atomic publication", async () => {
    expect(await operation("owner", task.id)).toEqual({
      data: {
        itemId: "item",
        noteId: "note",
        spaceId: "current-space",
      },
    });
    expect(mocks.files.finish).toHaveBeenCalledWith("owner", task.id);
    expect(mocks.notes.list).toHaveBeenCalledTimes(2);
  });
  it("does not publish without a destination and preserves failures before and after publication", async () => {
    mocks.notes.list.mockResolvedValueOnce({
      data: [],
    });
    expect((await operation("owner", task.id)).error?.code).toBe(
      CustomError.codes.NOT_FOUND,
    );
    expect(mocks.files.finish).not.toHaveBeenCalled();
    mocks.files.finish.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", task.id)).toEqual({
      error: ERROR,
    });
    mocks.notes.list
      .mockResolvedValueOnce({
        data: [
          {
            binding,
            spaceId: "space",
          },
        ],
      })
      .mockResolvedValueOnce({
        error: ERROR,
      });
    expect(await operation("owner", task.id)).toEqual({
      error: ERROR,
    });
  });
});
