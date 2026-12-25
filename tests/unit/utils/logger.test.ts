import type { Mock } from "vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import logger from "~~/server/utils/logger/logger.js";

const { destinationMock, pinoMock } = vi.hoisted(() => {
  const destinationFn = vi.fn(() => ({})) as Mock;

  const pinoFn = vi.fn(() => ({
    error: vi.fn(),
  })) as Mock;

  return {
    destinationMock: destinationFn,
    pinoMock: pinoFn,
  };
});

vi.mock("~~/server/utils/logger/logStorage/index.js", () => ({
  default: {
    destination: destinationMock,
  },
}));

// Mock `pino` so no real log files are written during tests
vi.mock("pino", () => ({
  default: pinoMock,
}));

// Captured at module load, before `vi.clearAllMocks` resets call history.
// Logger module creates `databaseLogger` (and its destination) first
const databaseDestination = destinationMock.mock.results[0]?.value;
const allDestination = destinationMock.mock.results[1]?.value;
const databaseLogger = pinoMock.mock.results[0]?.value as {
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
        databaseDestination,
        allDestination,
      ]).toContain(destination);
    }
  });

  it("selects separate rotating destinations", () => {
    expect(destinationCalls).toEqual([
      [
        "database",
      ],
      [
        "general",
      ],
    ]);
  });

  it("logs to the general channel by default", () => {
    const value = new Error("fatal failure");

    logger(value);

    expect(allLogger.error).toHaveBeenCalledTimes(1);
    expect(allLogger.error).toHaveBeenCalledWith({
      stack: expect.stringContaining("fatal"),
      value,
    });
    expect(databaseLogger.error).not.toHaveBeenCalled();
  });

  it("logs to the general channel when type is ALL", () => {
    logger("message", {
      type: LOG_TYPES.ALL,
    });

    expect(allLogger.error).toHaveBeenCalledTimes(1);
    expect(allLogger.error).toHaveBeenCalledWith({
      stack: expect.stringContaining("fatal"),
      value: "message",
    });
    expect(databaseLogger.error).not.toHaveBeenCalled();
  });

  it("logs to the database channel when type is DATABASE", () => {
    const value = {
      code: "40001",
      message: "serialization failure",
    };

    logger(value, {
      type: LOG_TYPES.DATABASE,
    });

    expect(databaseLogger.error).toHaveBeenCalledTimes(1);
    expect(databaseLogger.error).toHaveBeenCalledWith({
      stack: expect.stringContaining("database error"),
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

    expect(consoleErrorSpy).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});
