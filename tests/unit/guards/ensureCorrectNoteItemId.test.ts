/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureCorrectNoteItemId from "~~/server/guards/ensureCorrectNoteItemId.js";

const { createErrorMock, getRouterParamMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  getRouterParamMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
  getRouterParam: getRouterParamMock,
}));

type Event = Parameters<typeof ensureCorrectNoteItemId>[0];

const NOTE_ITEM_ID_PARAM = "noteItemId";
const VALID_NOTE_ITEM_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("ensureCorrectNoteItemId", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validated noteItem id", () => {
    getRouterParamMock.mockReturnValue(VALID_NOTE_ITEM_ID);

    const result = ensureCorrectNoteItemId(event);

    expect(result).toBe(VALID_NOTE_ITEM_ID);
    expect(getRouterParamMock).toHaveBeenCalledWith(event, NOTE_ITEM_ID_PARAM);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 400 with validator error message for invalid id", () => {
    getRouterParamMock.mockReturnValue("not-a-uuid");

    expect(() => ensureCorrectNoteItemId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Note's 'id' must be uuid v4 string",
    });
  });

  it("throws 400 when router param is missing", () => {
    getRouterParamMock.mockReturnValue(undefined);

    expect(() => ensureCorrectNoteItemId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Note's 'id' must be uuid v4 string",
    });
  });
});
