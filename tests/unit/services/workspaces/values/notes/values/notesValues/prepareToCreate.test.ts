import { describe, expect, it } from "vitest";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import prepareToCreate from "~~/server/services/workspaces/values/notes/values/notesValues/__prepareToCreate.js";

type NoteValueToPrepare = Omit<
  DbNoteValue,
  "id" | "createdAt" | "updatedAt"
> & {
  tempId?: string | undefined;
  createdAt?: string | null;
  updatedAt?: string | null;
};

const __createBaseNoteValue = (
  overrides: Partial<NoteValueToPrepare> = {},
): NoteValueToPrepare =>
  ({
    canBeComplete: true,
    complete: false,
    noteId: "note-id",
    tempId: "temp-value",
    type: "text",
    value: "value",
    ...overrides,
  }) as NoteValueToPrepare;

describe("notesValues service prepareToCreate", () => {
  it("strips tempId and generates uuid v4 ids", () => {
    const result = prepareToCreate([
      __createBaseNoteValue(),
      __createBaseNoteValue({
        tempId: undefined,
        value: "another",
      }),
    ]);

    expect(result).toHaveLength(2);
    for (const noteValue of result) {
      expect(noteValue.id).toMatch(UUID_V4_REGEX);
      expect("tempId" in noteValue).toBe(false);
    }
    expect(result[0]?.value).toBe("value");
    expect(result[1]?.value).toBe("another");
  });

  it("keeps the original order and other fields", () => {
    const result = prepareToCreate([
      __createBaseNoteValue({
        noteId: "note-1",
        value: "first",
      }),
      __createBaseNoteValue({
        noteId: "note-2",
        value: "second",
      }),
    ]);

    expect(result.map((v) => v.value)).toEqual([
      "first",
      "second",
    ]);
    expect(result.map((v) => v.noteId)).toEqual([
      "note-1",
      "note-2",
    ]);
    expect(result.map((v) => v.canBeComplete)).toEqual([
      true,
      true,
    ]);
    expect(result.map((v) => v.complete)).toEqual([
      false,
      false,
    ]);
    expect(result.map((v) => v.type)).toEqual([
      "text",
      "text",
    ]);
  });

  it("generates unique ids", () => {
    const result = prepareToCreate([
      __createBaseNoteValue(),
      __createBaseNoteValue(),
      __createBaseNoteValue(),
    ]);

    expect(new Set(result.map((v) => v.id)).size).toBe(3);
  });

  it("generates ISO timestamps and sets updatedAt to createdAt when not provided", () => {
    const result = prepareToCreate([
      __createBaseNoteValue(),
    ]);

    expect(result[0]?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(result[0]?.updatedAt).toBe(result[0]?.createdAt);
  });

  it("generates monotonic (strictly ascending) timestamps within one call", () => {
    const result = prepareToCreate([
      __createBaseNoteValue(),
      __createBaseNoteValue(),
      __createBaseNoteValue(),
    ]);

    const timestamps = result.map((v) => Date.parse(v.createdAt));
    expect(
      timestamps[0] !== undefined &&
        timestamps[1] !== undefined &&
        timestamps[2] !== undefined &&
        timestamps[0] < timestamps[1] &&
        timestamps[1] < timestamps[2],
    ).toBe(true);
  });

  it("keeps client-provided timestamps as is without adjusting them", () => {
    const createdAt = "2026-01-01T00:00:00.000Z";
    const updatedAt = "2026-01-02T00:00:00.000Z";

    const result = prepareToCreate([
      __createBaseNoteValue({
        createdAt,
        updatedAt,
      }),
      __createBaseNoteValue({
        // Equal to the previous one: the client is responsible for
        // uniqueness of its timestamps (they are not adjusted)
        createdAt,
        updatedAt,
      }),
    ]);

    expect(result[0]?.createdAt).toBe(createdAt);
    expect(result[0]?.updatedAt).toBe(updatedAt);
    expect(result[1]?.createdAt).toBe(createdAt);
    expect(result[1]?.updatedAt).toBe(updatedAt);
  });

  it("sets updatedAt to createdAt when only createdAt is provided", () => {
    const createdAt = "2026-01-01T00:00:00.000Z";

    const result = prepareToCreate([
      __createBaseNoteValue({
        createdAt,
      }),
    ]);

    expect(result[0]?.createdAt).toBe(createdAt);
    expect(result[0]?.updatedAt).toBe(createdAt);
  });
});
