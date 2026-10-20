import { beforeEach, describe, expect, it, vi } from "vitest";

import copy from "~~/server/services/workspaces/values/notes/values/notesValues/__copy.js";

const {
  createMock,
  getNoteByIdMock,
  getValueByIdMock,
  prepareMock,
  touchNoteMock,
  touchWorkspaceMock,
} = vi.hoisted(() => ({
  createMock: vi.fn(),
  getNoteByIdMock: vi.fn(),
  getValueByIdMock: vi.fn(),
  prepareMock: vi.fn(),
  touchNoteMock: vi.fn(),
  touchWorkspaceMock: vi.fn(),
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: {
    runTouchByIdTransaction: touchWorkspaceMock,
  },
}));
vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: {
    getById: getNoteByIdMock,
    runTouchByIdsTransaction: touchNoteMock,
  },
}));
vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: {
      create: createMock,
    },
  }),
);
vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/__getById.js",
  () => ({
    default: getValueByIdMock,
  }),
);
vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/__prepareToCreate.js",
  () => ({
    default: prepareMock,
  }),
);

const SOURCE = {
  complete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "source-id",
  noteId: "source-note-id",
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

describe("notesValues service copy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getValueByIdMock.mockResolvedValue({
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
        data: {
          success: true,
        },
      };
    });
  });

  it("normalizes completion and touches only the target hierarchy", async () => {
    const result = await copy(
      "source-id",
      "target-note-id",
      "target-workspace-id",
    );

    expect(prepareMock).toHaveBeenCalledWith([
      {
        complete: false,
        createdAt: null,
        noteId: "target-note-id",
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
    expect(touchWorkspaceMock).toHaveBeenCalledWith(
      "tx",
      "target-workspace-id",
      COPY.updatedAt,
    );
    expect(result).toEqual({
      data: COPY,
    });
  });
});
