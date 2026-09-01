import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureCorrectNoteValueId from "~~/server/guards/ensureCorrectNoteValueId.js";

const { createErrorMock, getRouterParamMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  getRouterParamMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
  getRouterParam: getRouterParamMock,
}));

type Event = Parameters<typeof ensureCorrectNoteValueId>[0];

const NOTE_VALUE_ID_PARAM = "noteValueId";
const VALID_NOTE_VALUE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("ensureCorrectNoteValueId", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validated noteValue id", () => {
    getRouterParamMock.mockReturnValue(VALID_NOTE_VALUE_ID);

    const result = ensureCorrectNoteValueId(event);

    expect(result).toBe(VALID_NOTE_VALUE_ID);
    expect(getRouterParamMock).toHaveBeenCalledWith(event, NOTE_VALUE_ID_PARAM);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 400 with validator error message for invalid id", () => {
    getRouterParamMock.mockReturnValue("not-a-uuid");

    expect(() => ensureCorrectNoteValueId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Note's 'id' must be uuid v4 string",
    });
  });

  it("throws 400 when router param is missing", () => {
    getRouterParamMock.mockReturnValue(undefined);

    expect(() => ensureCorrectNoteValueId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Note's 'id' must be uuid v4 string",
    });
  });
});
