/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";

const { createErrorMock, getRouterParamMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  getRouterParamMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
  getRouterParam: getRouterParamMock,
}));

type Event = Parameters<typeof ensureCorrectNoteId>[0];

const NOTE_ID_PARAM = "noteId";
const VALID_NOTE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("ensureCorrectNoteId", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validated noteId", () => {
    getRouterParamMock.mockReturnValue(VALID_NOTE_ID);

    const result = ensureCorrectNoteId(event);

    expect(result).toBe(VALID_NOTE_ID);
    expect(getRouterParamMock).toHaveBeenCalledWith(event, NOTE_ID_PARAM);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 400 with validator error message for invalid id", () => {
    getRouterParamMock.mockReturnValue("not-a-uuid");

    expect(() => ensureCorrectNoteId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Note's 'id' must be uuid v4 string",
    });
  });

  it("throws 400 when router param is missing", () => {
    getRouterParamMock.mockReturnValue(undefined);

    expect(() => ensureCorrectNoteId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Note's 'id' must be uuid v4 string",
    });
  });
});
