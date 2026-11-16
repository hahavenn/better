/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";

const { createErrorMock, getRouterParamMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  getRouterParamMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
  getRouterParam: getRouterParamMock,
}));

type Event = Parameters<typeof ensureCorrectSpaceId>[0];

const SPACE_ID_PARAM = "spaceId";
const VALID_SPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("ensureCorrectSpaceId", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validated space id", () => {
    getRouterParamMock.mockReturnValue(VALID_SPACE_ID);

    const result = ensureCorrectSpaceId(event);

    expect(result).toBe(VALID_SPACE_ID);
    expect(getRouterParamMock).toHaveBeenCalledWith(event, SPACE_ID_PARAM);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 400 with validator error message for invalid id", () => {
    getRouterParamMock.mockReturnValue("not-a-uuid");

    expect(() => ensureCorrectSpaceId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Space's id must be uuid v4 string",
    });
  });

  it("throws 400 when router param is missing", () => {
    getRouterParamMock.mockReturnValue(undefined);

    expect(() => ensureCorrectSpaceId(event)).toThrow();
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 400,
      statusText: "Space's id must be uuid v4 string",
    });
  });
});
