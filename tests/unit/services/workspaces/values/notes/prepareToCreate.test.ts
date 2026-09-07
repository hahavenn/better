import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import prepareToCreate from "~~/server/services/workspaces/values/notes/__prepareToCreate.js";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const { notesRepositoryMock, notesValuesServiceMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    getById: vi.fn(),
  },
  notesValuesServiceMock: {
    prepareToCreate: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesServiceMock,
  }),
);

type NoteValueToPrepare = Omit<DbNoteValue, "id" | "noteId"> & {
  tempId?: string | undefined;
};

type NoteToPrepare = Omit<DbNote, "id"> & {
  tempId?: string | undefined;
  values: NoteValueToPrepare[];
};

const __createBaseNoteValue = (
  overrides: Partial<NoteValueToPrepare> = {},
): NoteValueToPrepare =>
  ({
    canBeComplete: true,
    complete: false,
    tempId: "temp-value",
    type: "text",
    value: "value",
    ...overrides,
  }) as NoteValueToPrepare;

const __createBaseNote = (
  overrides: Partial<NoteToPrepare> = {},
): NoteToPrepare =>
  ({
    afterId: null,
    name: "note",
    tempId: "temp-note",
    values: [
      __createBaseNoteValue(),
    ],
    workspaceId: "workspace-id",
    ...overrides,
  }) as NoteToPrepare;

describe("notes service prepareToCreate", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default notesValues preparation: mimics the real service —
    // strips tempId and assigns a predictable id per value
    notesValuesServiceMock.prepareToCreate.mockImplementation(
      (values: NoteValueToPrepare[]) =>
        values.map((v: NoteValueToPrepare, i: number) => {
          const { tempId: _tempId, ...rest } = v;
          return {
            ...rest,
            id: `value-id-${i}`,
          };
        }),
    );
  });

  it("strips tempId, generates note id and prepares values with generated noteId", async () => {
    const result = await prepareToCreate([
      __createBaseNote(),
    ]);

    const note = result[0];
    expect(note?.id).toMatch(UUID_V4_REGEX);
    expect("tempId" in (note ?? {})).toBe(false);
    expect(note?.name).toBe("note");
    expect(note?.workspaceId).toBe("workspace-id");
    expect(note?.afterId).toBeNull();

    expect(notesValuesServiceMock.prepareToCreate).toHaveBeenCalledWith([
      {
        canBeComplete: true,
        complete: false,
        noteId: note?.id,
        tempId: "temp-value",
        type: "text",
        value: "value",
      },
    ]);
    expect(note?.values).toEqual([
      {
        canBeComplete: true,
        complete: false,
        id: "value-id-0",
        noteId: note?.id,
        type: "text",
        value: "value",
      },
    ]);
  });

  it("keeps afterId when note with afterId exists", async () => {
    notesRepositoryMock.getById.mockResolvedValue({
      data: {
        id: "after-id",
      },
    });

    const result = await prepareToCreate([
      __createBaseNote({
        afterId: "after-id",
      }),
    ]);

    expect(notesRepositoryMock.getById).toHaveBeenCalledWith("after-id", [
      "id",
    ]);
    expect(result[0]?.afterId).toBe("after-id");
  });

  it("falls back to null for the first note and to the first created note id for subsequent notes when afterId doesn't exist", async () => {
    notesRepositoryMock.getById.mockResolvedValue({
      data: undefined,
    });

    const result = await prepareToCreate([
      __createBaseNote({
        afterId: "missing-1",
      }),
      __createBaseNote({
        afterId: "missing-2",
        values: [],
      }),
    ]);

    expect(notesRepositoryMock.getById).toHaveBeenCalledTimes(2);
    expect(result[0]?.afterId).toBeNull();
    expect(result[1]?.afterId).toBe(result[0]?.id);
  });

  it("does not check the database and chains notes when afterId is not provided", async () => {
    const result = await prepareToCreate([
      __createBaseNote(),
      __createBaseNote({
        values: [],
      }),
    ]);

    expect(notesRepositoryMock.getById).not.toHaveBeenCalled();
    expect(result[0]?.afterId).toBeNull();
    expect(result[1]?.afterId).toBe(result[0]?.id);
  });
});
