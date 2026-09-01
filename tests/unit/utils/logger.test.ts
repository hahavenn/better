import type { Mock } from "vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import logger from "~~/server/utils/logger/logger.js";

const { destinationMock, pinoMock } = vi.hoisted(() => {
  const destinationFn = vi.fn(() => ({})) as Mock;

  const pinoFn = vi.fn(() => ({
    error: vi.fn(),
  })) as Mock & {
    destination: Mock;
  };

  pinoFn.destination = destinationFn;

  return {
    destinationMock: destinationFn,
    pinoMock: pinoFn,
  };
});

// Mock `pino` so no real log files are written during tests
vi.mock("pino", () => ({
  default: pinoMock,
}));

// Captured at module load, before `vi.clearAllMocks` resets call history.
// Logger module creates `sqliteLogger` (and its destination) first
const sqliteDestination = destinationMock.mock.results[0]?.value;
const allDestination = destinationMock.mock.results[1]?.value;
const sqliteLogger = pinoMock.mock.results[0]?.value as {
  error: Mock;
};
const allLogger = pinoMock.mock.results[1]?.value as {
  error: Mock;
};
const pinoCalls = [
  ...pinoMock.mock.calls,
];
const destinationCalls = [
  ...destinationMock.mock.calls,
];

describe("logger", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("configures both pino loggers with error level and nestedKey", () => {
    expect(pinoCalls).toHaveLength(2);

    for (const [options, destination] of pinoCalls) {
      expect(options).toEqual({
        level: "error",
        nestedKey: "fatalObject",
      });
      expect([
        sqliteDestination,
        allDestination,
      ]).toContain(destination);
    }
  });

  it("creates destinations for sqlite.logs and all.logs", () => {
    expect(destinationCalls).toHaveLength(2);
    expect(destinationCalls[0]?.[0]).toEqual({
      dest: expect.stringContaining("sqlite.logs"),
      mkdir: true,
    });
    expect(destinationCalls[1]?.[0]).toEqual({
      dest: expect.stringContaining("all.logs"),
      mkdir: true,
    });
  });

  it("logs to all.logs by default", () => {
    const value = new Error("fatal failure");

    logger(value);

    expect(allLogger.error).toHaveBeenCalledTimes(1);
    expect(allLogger.error).toHaveBeenCalledWith({
      stack: expect.stringContaining("fatal"),
      value,
    });
    expect(sqliteLogger.error).not.toHaveBeenCalled();
  });

  it("logs to all.logs when type is ALL", () => {
    logger("message", {
      type: LOG_TYPES.ALL,
    });

    expect(allLogger.error).toHaveBeenCalledTimes(1);
    expect(allLogger.error).toHaveBeenCalledWith({
      stack: expect.stringContaining("fatal"),
      value: "message",
    });
    expect(sqliteLogger.error).not.toHaveBeenCalled();
  });

  it("logs to sqlite.logs when type is SQLITE", () => {
    const value = {
      code: "SQLITE_BUSY",
      message: "database is locked",
    };

    logger(value, {
      type: LOG_TYPES.SQLITE,
    });

    expect(sqliteLogger.error).toHaveBeenCalledTimes(1);
    expect(sqliteLogger.error).toHaveBeenCalledWith({
      stack: expect.stringContaining("sqlite error"),
      value,
    });
    expect(allLogger.error).not.toHaveBeenCalled();
  });

  it("does not duplicate log to console outside of dev mode", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      // Intentional no-op: suppress console output during the test
      .mockImplementation(() => {
        /* no-op */
      });

    logger("message");

    // `import.meta.dev` is undefined in the node test environment
    expect(consoleErrorSpy).toHaveBeenCalledTimes(
      import.meta.dev === true ? 1 : 0,
    );

    consoleErrorSpy.mockRestore();
  });
});
