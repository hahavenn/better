/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import copy from "~~/server/services/spaces/values/notes/items/noteItems/__copy.js";

const {
  createMock,
  getNoteByIdMock,
  getItemByIdMock,
  prepareMock,
  touchNoteMock,
  touchSpaceMock,
} = vi.hoisted(() => ({
  createMock: vi.fn(),
  getNoteByIdMock: vi.fn(),
  getItemByIdMock: vi.fn(),
  prepareMock: vi.fn(),
  touchNoteMock: vi.fn(),
  touchSpaceMock: vi.fn(),
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: {
    runTouchByIdTransaction: touchSpaceMock,
  },
}));
vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: {
    getById: getNoteByIdMock,
    runTouchByIdsTransaction: touchNoteMock,
  },
}));
vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: {
      create: createMock,
    },
  }),
);
vi.mock(
  "~~/server/services/spaces/values/notes/items/noteItems/__getById.js",
  () => ({
    default: getItemByIdMock,
  }),
);
vi.mock(
  "~~/server/services/spaces/values/notes/items/noteItems/__prepareToCreate.js",
  () => ({
    default: prepareMock,
  }),
);

const SOURCE = {
  complete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "source-id",
  noteId: "source-note-id",
  file: null,
  fileId: null,
  type: "text",
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "Value",
};
const COPY = {
  ...SOURCE,
  complete: false,
  createdAt: "2026-01-02T00:00:00.000Z",
  id: "copy-id",
  noteId: "target-note-id",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

describe("noteItems service copy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getItemByIdMock.mockResolvedValue({
      data: SOURCE,
    });
    getNoteByIdMock.mockResolvedValue({
      data: {
        canBeComplete: false,
      },
    });
    prepareMock.mockReturnValue([
      COPY,
    ]);
    createMock.mockImplementation(async (_values, callback) => {
      await callback("tx");
      return {
        data: [
          COPY,
        ],
      };
    });
  });

  it("normalizes completion and touches only the target hierarchy", async () => {
    const result = await copy("source-id", "target-note-id", "target-space-id");

    expect(prepareMock).toHaveBeenCalledWith([
      {
        complete: false,
        createdAt: null,
        noteId: "target-note-id",
        file: null,
        fileId: null,
        type: "text",
        updatedAt: null,
        value: "Value",
      },
    ]);
    expect(touchNoteMock).toHaveBeenCalledWith(
      "tx",
      [
        "target-note-id",
      ],
      COPY.updatedAt,
    );
    expect(touchSpaceMock).toHaveBeenCalledWith(
      "tx",
      "target-space-id",
      COPY.updatedAt,
    );
    expect(result).toEqual({
      data: COPY,
    });
  });
});
