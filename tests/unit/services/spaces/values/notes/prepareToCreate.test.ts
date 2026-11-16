/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import prepareToCreate from "~~/server/services/spaces/values/notes/__prepareToCreate.js";

const { notesRepositoryMock, noteItemsServiceMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    getById: vi.fn(),
  },
  noteItemsServiceMock: {
    prepareToCreate: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/services/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: noteItemsServiceMock,
  }),
);

type NoteItemToPrepare = Omit<
  DbNoteItem,
  "id" | "noteId" | "createdAt" | "updatedAt"
> & {
  tempId?: string | undefined;
  createdAt?: string | null;
  updatedAt?: string | null;
};

type NoteToPrepare = Omit<DbNote, "id" | "createdAt" | "updatedAt"> & {
  tempId?: string | undefined;
  createdAt?: string | null;
  updatedAt?: string | null;
  items: NoteItemToPrepare[];
};

const __createBaseNoteItem = (
  overrides: Partial<NoteItemToPrepare> = {},
): NoteItemToPrepare =>
  ({
    complete: false,
    tempId: "temp-value",
    file: null,
    fileId: null,
    type: "text",
    value: "value",
    ...overrides,
  }) as NoteItemToPrepare;

const __createBaseNote = (
  overrides: Partial<NoteToPrepare> = {},
): NoteToPrepare =>
  ({
    afterId: null,
    canBeComplete: true,
    name: "note",
    tempId: "temp-note",
    items: [
      __createBaseNoteItem(),
    ],
    spaceId: "space-id",
    ...overrides,
  }) as NoteToPrepare;

describe("notes service prepareToCreate", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default note items preparation: mimics the real service —
    // strips tempId and assigns a predictable id per item
    noteItemsServiceMock.prepareToCreate.mockImplementation(
      (items: NoteItemToPrepare[]) =>
        items.map((item: NoteItemToPrepare, i: number) => {
          const { tempId: _tempId, ...rest } = item;
          return {
            ...rest,
            id: `value-id-${i}`,
          };
        }),
    );
  });

  it("strips tempId, generates note id and prepares items with generated noteId", async () => {
    const result = await prepareToCreate([
      __createBaseNote(),
    ]);

    const note = result[0];
    expect(note?.id).toMatch(UUID_V4_REGEX);
    expect("tempId" in (note ?? {})).toBe(false);
    expect(note?.name).toBe("note");
    expect(note?.spaceId).toBe("space-id");
    expect(note?.afterId).toBeNull();

    expect(noteItemsServiceMock.prepareToCreate).toHaveBeenCalledWith([
      {
        complete: false,
        noteId: note?.id,
        tempId: "temp-value",
        file: null,
        fileId: null,
        type: "text",
        value: "value",
      },
    ]);
    expect(note?.items).toEqual([
      {
        complete: false,
        id: "value-id-0",
        noteId: note?.id,
        file: null,
        fileId: null,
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

  it("uses provided existing ids without checking the database", async () => {
    const result = await prepareToCreate(
      [
        __createBaseNote({
          afterId: "after-id",
        }),
      ],
      {
        existingNoteIds: new Set([
          "after-id",
        ]),
      },
    );

    expect(notesRepositoryMock.getById).not.toHaveBeenCalled();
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
        items: [],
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
        items: [],
      }),
    ]);

    expect(notesRepositoryMock.getById).not.toHaveBeenCalled();
    expect(result[0]?.afterId).toBeNull();
    expect(result[1]?.afterId).toBe(result[0]?.id);
  });

  it("generates ISO timestamps and sets updatedAt to createdAt when not provided", async () => {
    const result = await prepareToCreate([
      __createBaseNote(),
    ]);

    expect(result[0]?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(result[0]?.updatedAt).toBe(result[0]?.createdAt);
  });

  it("generates monotonic (strictly ascending) timestamps within one call", async () => {
    const result = await prepareToCreate([
      __createBaseNote({
        items: [],
      }),
      __createBaseNote({
        items: [],
      }),
      __createBaseNote({
        items: [],
      }),
    ]);

    const timestamps = result.map((n) => Date.parse(n.createdAt));
    expect(
      timestamps[0] !== undefined &&
        timestamps[1] !== undefined &&
        timestamps[2] !== undefined &&
        timestamps[0] < timestamps[1] &&
        timestamps[1] < timestamps[2],
    ).toBe(true);
  });

  it("keeps client-provided timestamps as is without adjusting them", async () => {
    const createdAt = "2026-01-01T00:00:00.000Z";
    const updatedAt = "2026-01-02T00:00:00.000Z";

    const result = await prepareToCreate([
      __createBaseNote({
        createdAt,
        updatedAt,
        items: [],
      }),
      __createBaseNote({
        // Equal to the previous one: the client is responsible for
        // uniqueness of its timestamps (they are not adjusted)
        createdAt,
        updatedAt,
        items: [],
      }),
    ]);

    expect(result[0]?.createdAt).toBe(createdAt);
    expect(result[0]?.updatedAt).toBe(updatedAt);
    expect(result[1]?.createdAt).toBe(createdAt);
    expect(result[1]?.updatedAt).toBe(updatedAt);
  });

  it("sets updatedAt to createdAt when only createdAt is provided", async () => {
    const createdAt = "2026-01-01T00:00:00.000Z";

    const result = await prepareToCreate([
      __createBaseNote({
        createdAt,
        items: [],
      }),
    ]);

    expect(result[0]?.createdAt).toBe(createdAt);
    expect(result[0]?.updatedAt).toBe(createdAt);
  });
});
