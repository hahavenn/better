/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import copyMany from "~~/server/services/spaces/values/notes/items/noteItems/__copyMany.js";

const {
  createMock,
  getNoteByIdMock,
  getSelectedMock,
  prepareMock,
  touchNoteMock,
  touchSpaceMock,
} = vi.hoisted(() => ({
  createMock: vi.fn(),
  getNoteByIdMock: vi.fn(),
  getSelectedMock: vi.fn(),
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
  "~~/server/services/spaces/values/notes/items/noteItems/__getSelectedByNoteId.js",
  () => ({
    default: getSelectedMock,
  }),
);
vi.mock(
  "~~/server/services/spaces/values/notes/items/noteItems/__prepareToCreate.js",
  () => ({
    default: prepareMock,
  }),
);

const SOURCES = [
  {
    complete: true,
    id: "first-id",
    file: null,
    fileId: null,
    type: "text",
    value: "First",
  },
  {
    complete: false,
    id: "second-id",
    file: null,
    fileId: null,
    type: "text",
    value: "Second",
  },
] as never[];
const COPIES = [
  {
    id: "first-copy-id",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "second-copy-id",
    updatedAt: "2026-01-02T00:00:00.001Z",
  },
] as never[];

describe("noteItems service copyMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSelectedMock.mockResolvedValue({
      data: SOURCES,
    });
    getNoteByIdMock.mockResolvedValue({
      data: {
        canBeComplete: false,
      },
    });
    prepareMock.mockReturnValue(COPIES);
    createMock.mockImplementation(async (_values, cascade) => {
      await cascade("tx");
      return {
        data: COPIES,
      };
    });
  });

  it("normalizes copies in source order and touches the target hierarchy", async () => {
    const result = await copyMany(
      "source-note-id",
      [
        "second-id",
        "first-id",
      ],
      "target-note-id",
      "target-space-id",
    );

    expect(getSelectedMock).toHaveBeenCalledWith("source-note-id", [
      "second-id",
      "first-id",
    ]);
    expect(prepareMock).toHaveBeenCalledWith([
      {
        complete: false,
        createdAt: null,
        noteId: "target-note-id",
        file: null,
        fileId: null,
        type: "text",
        updatedAt: null,
        value: "First",
      },
      {
        complete: false,
        createdAt: null,
        noteId: "target-note-id",
        file: null,
        fileId: null,
        type: "text",
        updatedAt: null,
        value: "Second",
      },
    ]);
    expect(touchNoteMock).toHaveBeenCalledWith(
      "tx",
      [
        "target-note-id",
      ],
      "2026-01-02T00:00:00.001Z",
    );
    expect(touchSpaceMock).toHaveBeenCalledWith(
      "tx",
      "target-space-id",
      "2026-01-02T00:00:00.001Z",
    );
    expect(result).toEqual({
      data: COPIES,
    });
  });

  it("returns not found when the target note is missing", async () => {
    getNoteByIdMock.mockResolvedValue({
      data: undefined,
    });

    await expect(
      copyMany(
        "source-note-id",
        [
          "first-id",
        ],
        "target-note-id",
        "target-space-id",
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      },
    });
    expect(createMock).not.toHaveBeenCalled();
  });
});
