/**
 * Request boundaries for password endpoints.
 *
 * @module-tag space/passwords
 */
import { describe, expect, it, vi } from "vitest";

import ensurePasswordRequest from "~~/server/guards/ensurePasswordRequest.js";

const mocks = vi.hoisted(() => ({
  setHeader: vi.fn(),
  getHeader: vi.fn(),
  createError: (options: unknown) => options,
}));
vi.mock("#imports", () => mocks);

describe("ensurePasswordRequest", () => {
  it.each([
    [
      "GET",
      "same-origin",
      undefined,
      null,
    ],
    [
      "GET",
      "cross-site",
      undefined,
      403,
    ],
    [
      "POST",
      "same-origin",
      "application/json; charset=UTF-8",
      null,
    ],
    [
      "POST",
      "same-origin",
      "text/plain",
      400,
    ],
    [
      "POST",
      "cross-site",
      "application/json",
      403,
    ],
  ] as const)(
    "checks %s from %s with %s",
    (method, origin, contentType, status) => {
      const event = {
        method,
      } as Parameters<typeof ensurePasswordRequest>[0];
      mocks.getHeader.mockImplementation((_event, name) =>
        name === "sec-fetch-site" ? origin : contentType,
      );
      const run = () => ensurePasswordRequest(event);
      if (status === null) {
        expect(run).not.toThrow();
      } else {
        expect(run).toThrow(
          expect.objectContaining({
            status,
          }),
        );
      }
      expect(mocks.setHeader).toHaveBeenCalledWith(
        event,
        "Cache-Control",
        "private, no-store",
      );
    },
  );
});
