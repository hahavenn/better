/**
 * Process-owned capacity queue release and bounds.
 *
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import exclusive from "~~/server/utils/files/capacity/__coordinateCapacity.js";
import CustomError from "~~/shared/helpers/error/customError.js";

afterEach(() => vi.useRealTimers());
describe("capacity coordination", () => {
  it("serializes competing admissions and releases on a failed write", async () => {
    const gate = Promise.withResolvers<void>();
    const order: string[] = [];
    const first = exclusive(async () => {
      order.push("first");
      await gate.promise;
      throw new Error("write failed");
    });
    const caught = expect(first).rejects.toThrow("write failed");
    const second = exclusive(() => {
      order.push("second");
      return Promise.resolve(2);
    });
    await Promise.resolve();
    expect(order).toEqual([
      "first",
    ]);
    gate.resolve();
    await caught;
    await expect(second).resolves.toBe(2);
    expect(order).toEqual([
      "first",
      "second",
    ]);
    await expect(exclusive(async () => 3)).resolves.toBe(3);
  });

  it("bounds waiting owners and removes timed-out waiters before late release", async () => {
    vi.useFakeTimers();
    const gate = Promise.withResolvers<void>();
    const active = exclusive(() => gate.promise);
    const run = vi.fn(async () => null);
    const waiters = Array.from(
      {
        length: 128,
      },
      () => exclusive(run).catch((error: unknown) => error),
    );
    await expect(exclusive(run)).rejects.toMatchObject({
      code: CustomError.codes.RETRY,
    });
    await vi.advanceTimersByTimeAsync(30_000);
    for (const result of await Promise.all(waiters)) {
      expect(result).toMatchObject({
        code: CustomError.codes.RETRY,
      });
    }
    expect(run).not.toHaveBeenCalled();
    gate.resolve();
    await active;
    await expect(exclusive(async () => "released")).resolves.toBe("released");
    expect(vi.getTimerCount()).toBe(0);
  });
});
