import { resolve } from "node:path";
import process from "node:process";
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

  it("creates destinations for database.logs and all.logs", () => {
    expect(destinationCalls).toHaveLength(2);
    expect(destinationCalls[0]?.[0]).toEqual({
      dest: resolve(process.cwd(), "logs", "database.logs"),
      mkdir: true,
    });
    expect(destinationCalls[1]?.[0]).toEqual({
      dest: resolve(process.cwd(), "logs", "all.logs"),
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
    expect(databaseLogger.error).not.toHaveBeenCalled();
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
    expect(databaseLogger.error).not.toHaveBeenCalled();
  });

  it("logs to database.logs when type is DATABASE", () => {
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
