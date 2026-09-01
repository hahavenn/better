import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import withDbRetry from "~~/server/utils/db/withDbRetry.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";

// `withDbRetry` imports `isSQLiteError` from `#imports` (Nuxt auto-imports),
// which is unavailable in the node test environment — provide the real
// implementation so the SQLITE_BUSY detection works as in production
vi.mock("#imports", async () => {
  const { default: isSQLiteError } = await import(
    "~~/server/utils/typeGuards/isSQLiteError.js"
  );

  return {
    isSQLiteError,
  };
});

describe("withDbRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns operation result without retries on success", async () => {
    const operation = vi.fn(async () => "result");

    await expect(withDbRetry(operation)).resolves.toBe("result");
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("retries with exponential backoff on SQLITE_BUSY and returns result when operation succeeds", async () => {
    const busyError = __createSQLiteError("SQLITE_BUSY");
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(busyError)
      .mockRejectedValueOnce(busyError)
      .mockResolvedValueOnce("recovered");

    const promise = withDbRetry(operation);

    // First attempt happens immediately and fails
    expect(operation).toHaveBeenCalledTimes(1);

    // Second attempt after 100ms backoff
    await vi.advanceTimersByTimeAsync(99);
    expect(operation).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(operation).toHaveBeenCalledTimes(2);

    // Third attempt after 200ms backoff — succeeds
    await vi.advanceTimersByTimeAsync(200);
    expect(operation).toHaveBeenCalledTimes(3);

    await expect(promise).resolves.toBe("recovered");
  });

  it("throws the original SQLITE_BUSY error after 5 failed attempts", async () => {
    const busyError = __createSQLiteError("SQLITE_BUSY");
    const operation = vi.fn(() => {
      throw busyError;
    });

    const promise = withDbRetry(operation);

    // Attach a real handler synchronously so the rejection is never reported
    // as unhandled (Vitest's `expect().rejects` attaches its handler lazily)
    promise.catch(() => {
      /* handled below via rejectionAssertion */
    });
    const rejectionAssertion = expect(promise).rejects.toBe(busyError);

    // Attempts at 0ms, 100ms, 300ms, 700ms, 1500ms (exponential backoff)
    await vi.advanceTimersByTimeAsync(100 + 200 + 400 + 800);

    await rejectionAssertion;
    expect(operation).toHaveBeenCalledTimes(5);
  });

  it("re-throws non-SQLITE_BUSY sqlite error immediately without retries", async () => {
    const constraintError = __createSQLiteError("SQLITE_CONSTRAINT");
    const operation = vi.fn(() => {
      throw constraintError;
    });

    await expect(withDbRetry(operation)).rejects.toBe(constraintError);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("re-throws non-sqlite error immediately without retries", async () => {
    const plainError = new Error("unexpected failure");
    const operation = vi.fn(() => {
      throw plainError;
    });

    await expect(withDbRetry(operation)).rejects.toBe(plainError);
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
