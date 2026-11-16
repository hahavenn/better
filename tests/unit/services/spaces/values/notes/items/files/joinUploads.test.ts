/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import createTask from "~~/tests/helpers/uploads/__createTask.js";

import operation from "~~/server/services/spaces/values/notes/items/files/__joinUploads.js";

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

describe("NoteFilesService.joinUploads", () => {
  it("keeps the replacement comparison token in recovery and returns null for ordinary attachments", () => {
    const result = operation(
      [
        task,
      ],
      [
        {
          binding: {
            ...binding,
            itemId: null,
            replaceItemId: "target",
            expectedFileId: "previous",
          },
          spaceId: "space",
        },
      ],
    );
    expect(result[0]?.replacement).toEqual({
      itemId: "target",
      fileId: "previous",
    });
    const regular = operation(
      [
        task,
      ],
      [
        {
          binding,
          spaceId: "space",
        },
      ],
    );
    expect(regular[0]?.replacement).toBeNull();
  });
  it("uses binding order and timestamps while dropping absent generic resources", () => {
    const older = new Date(Date.parse(task.updatedAt) - 1).toISOString();
    const newer = new Date(Date.parse(task.updatedAt) + 1).toISOString();
    const result = operation(
      [
        task,
      ],
      [
        {
          binding: {
            ...binding,
            updatedAt: newer,
          },
          spaceId: "moved",
        },
        {
          binding: {
            ...binding,
            uploadId: "missing",
            updatedAt: older,
          },
          spaceId: "space",
        },
      ],
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: task.id,
      createdAt: binding.createdAt,
      updatedAt: newer,
      spaceId: "moved",
    });
  });
});
