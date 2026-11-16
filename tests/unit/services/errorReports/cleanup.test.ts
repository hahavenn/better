/**
 * Tests for error-reports and files.
 *
 * @module-tag error-reports
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import cleanup from "~~/server/services/errorReports/__cleanup.js";

const mocks = vi.hoisted(() => ({
  known: vi.fn(),
  collect: vi.fn(),
  logger: vi.fn(),
}));
vi.mock("#imports", () => ({
  logger: mocks.logger,
}));
vi.mock("~~/server/repositories/errorReports/index.js", () => ({
  default: {
    known: mocks.known,
  },
}));
vi.mock("~~/server/utils/files/attachments/index.js", () => ({
  default: {
    collect: mocks.collect,
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.known.mockResolvedValue({
    data: [
      "live",
    ],
  });
  mocks.collect.mockImplementation(async (_namespace, known) => {
    expect(
      await known([
        "live",
        "gone",
      ]),
    ).toEqual([
      "live",
    ]);
  });
});
describe("report attachment cleanup", () => {
  it("supplies live parents to storage reconciliation", async () => {
    expect(await cleanup()).toEqual({
      data: null,
    });
    expect(mocks.collect).toHaveBeenCalledWith(
      "errorReports",
      expect.any(Function),
    );
    expect(mocks.known).toHaveBeenCalledWith([
      "live",
      "gone",
    ]);
  });
  it("retains database errors and maps filesystem failure", async () => {
    const error = {
      code: "retry",
      message: "Try again",
    };
    mocks.known.mockResolvedValue({
      error,
    });
    expect(await cleanup()).toEqual({
      error,
    });
    mocks.collect.mockRejectedValue(new Error("Disk failure"));
    expect(await cleanup()).toEqual({
      error: {
        code: "fatal",
        message: "Report attachment cleanup failed",
      },
    });
    expect(mocks.logger).toHaveBeenCalled();
  });
});
