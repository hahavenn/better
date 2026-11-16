/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createTask from "~~/tests/helpers/uploads/__createTask.js";

import operation from "~~/server/services/spaces/values/notes/items/files/__create.js";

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

describe("NoteFilesService.create", () => {
  it("passes feature binding work into the generic reservation transaction and joins its results", async () => {
    const input = {
      files: [
        task,
      ],
      noteId: "note",
      spaceId: "space",
    };
    const result = await operation("owner", input);
    expect(result.data?.[0]).toMatchObject({
      id: task.id,
      noteId: "note",
      spaceId: "current-space",
    });
    const options = mocks.files.create.mock.calls[0]?.[2];
    expect(options.consumer).toBe("notes");
    await options.runCreateTransaction("tx", [
      task,
    ]);
    expect(mocks.notes.runCreateTransaction).toHaveBeenCalledWith(
      "tx",
      "owner",
      input,
      [
        task,
      ],
    );
  });
  it("preserves generic and binding errors", async () => {
    mocks.files.create.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(
      await operation("owner", {
        files: [],
        noteId: "note",
        spaceId: "space",
      }),
    ).toEqual({
      error: ERROR,
    });
    mocks.notes.list.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(
      await operation("owner", {
        files: [],
        noteId: "note",
        spaceId: "space",
      }),
    ).toEqual({
      error: ERROR,
    });
  });
});
