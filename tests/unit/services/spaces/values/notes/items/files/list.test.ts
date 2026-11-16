/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createTask from "~~/tests/helpers/uploads/__createTask.js";

import operation from "~~/server/services/spaces/values/notes/items/files/__list.js";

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

describe("NoteFilesService.list", () => {
  it("joins accessible records to their current destinations", async () => {
    expect((await operation("owner")).data?.[0]).toMatchObject({
      id: task.id,
      spaceId: "current-space",
      noteId: "note",
    });
    expect(mocks.files.list).toHaveBeenCalledWith("owner");
    expect(mocks.notes.list).toHaveBeenCalledWith("owner");
  });
  it("preserves either infrastructure error", async () => {
    mocks.files.list.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner")).toEqual({
      error: ERROR,
    });
    mocks.notes.list.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner")).toEqual({
      error: ERROR,
    });
  });
});
