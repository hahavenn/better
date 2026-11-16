/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import ensureFileId from "~~/server/guards/ensureFileId.js";

const mocks = vi.hoisted(() => ({
  param: vi.fn(),
}));
vi.mock("#imports", () => ({
  getRouterParam: mocks.param,
  createError: (value: unknown) => value,
}));

describe("ensureFileId", () => {
  it("returns a valid resource UUID", () => {
    const id = createBaseData().id;
    mocks.param.mockReturnValue(id);
    expect(ensureFileId({} as never)).toBe(id);
  });

  it.each([
    undefined,
    "invalid",
    "../private",
  ])("conceals invalid resource %s as 404", (id) => {
    mocks.param.mockReturnValue(id);
    expect(() => ensureFileId({} as never)).toThrow(
      expect.objectContaining({
        statusCode: 404,
      }),
    );
  });
});
