/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import duplicateMany from "~~/server/services/spaces/values/notes/items/noteItems/__duplicateMany.js";

const {
  createMock,
  getSelectedMock,
  prepareMock,
  touchNoteMock,
  touchSpaceMock,
} = vi.hoisted(() => ({
  createMock: vi.fn(),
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

const DUPLICATES = [
  {
    id: "copy-id",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
] as never[];

describe("noteItems service duplicateMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSelectedMock.mockResolvedValue({
      data: [
        {
          complete: true,
          file: null,
          fileId: null,
          type: "text",
          value: "Value",
        },
      ],
    });
    prepareMock.mockReturnValue(DUPLICATES);
    createMock.mockImplementation(async (_values, cascade) => {
      await cascade("tx");
      return {
        data: DUPLICATES,
      };
    });
  });

  it("creates source-ordered duplicates and touches their hierarchy", async () => {
    const result = await duplicateMany("space-id", "note-id", [
      "item-id",
    ]);

    expect(prepareMock).toHaveBeenCalledWith([
      {
        complete: true,
        createdAt: null,
        noteId: "note-id",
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
        "note-id",
      ],
      "2026-01-02T00:00:00.000Z",
    );
    expect(touchSpaceMock).toHaveBeenCalledWith(
      "tx",
      "space-id",
      "2026-01-02T00:00:00.000Z",
    );
    expect(result).toEqual({
      data: DUPLICATES,
    });
  });
});
