import { describe, expect, it, vi } from "vitest";

import abortable from "~~/app/utils/fetch/abortable.js";

describe("abortable work", () => {
  it("settles cancellation before an uncooperative dependency and ignores its late rejection", async () => {
    const controller = new AbortController();
    let fail: (reason: Error) => void = () => undefined;
    const dependency = new Promise<never>((_resolve, reject) => {
      fail = reject;
    });
    const result = abortable(() => dependency, controller.signal);
    const assertion = expect(result).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    await assertion;
    fail(new Error("late"));
    await Promise.resolve();
  });

  it("does not start blocked work", async () => {
    const controller = new AbortController();
    controller.abort();
    const work = vi.fn();
    await expect(abortable(work, controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(work).not.toHaveBeenCalled();
  });

  it.each([
    "success",
    "failure",
    "cancel",
  ])("releases its listener on %s", async (mode) => {
    const controller = new AbortController();
    const add = vi.spyOn(controller.signal, "addEventListener");
    const remove = vi.spyOn(controller.signal, "removeEventListener");
    const result = abortable(() => {
      if (mode === "failure") {
        throw new Error("failed");
      }
      return Promise.resolve("done");
    }, controller.signal);
    if (mode === "cancel") {
      controller.abort();
    }
    if (mode === "success") {
      await expect(result).resolves.toBe("done");
    } else {
      await expect(result).rejects.toBeDefined();
    }
    expect(remove).toHaveBeenCalledWith("abort", add.mock.calls[0]?.[1]);
  });
});
