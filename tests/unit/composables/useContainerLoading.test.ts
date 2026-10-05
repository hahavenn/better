import { describe, expect, it, vi } from "vitest";

vi.mock("vue", async () => ({
  ...(await vi.importActual<typeof import("vue")>("vue")),
  inject: <T>(_key: unknown, defaultValue: T) => defaultValue,
}));

import useContainerLoading from "~~/app/composables/useContainerLoading.js";

describe("useContainerLoading", () => {
  it("provides a safe no-op API outside a container", async () => {
    const loading = useContainerLoading();

    expect(loading.isLoading.value).toBe(false);
    expect(loading.start()()).toBeUndefined();
    await expect(loading.track(async () => "result")).resolves.toBe("result");
  });

  it("passes through a rejected operation outside a container", async () => {
    const error = new Error("operation failed");

    await expect(
      useContainerLoading().track(() => Promise.reject(error)),
    ).rejects.toBe(error);
  });
});
