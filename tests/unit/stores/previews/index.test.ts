/**
 * Tests for files.
 *
 * @module-tag files
 */
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import usePreviewsStore from "~~/app/stores/previews/index.js";
import useRequestsStore from "~~/app/stores/requests.js";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  create: vi.fn(),
}));
vi.mock("~~/app/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));
vi.mock("~~/app/utils/files/createPreview.js", () => ({
  default: mocks.create,
}));

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
  mocks.request.mockResolvedValue({
    ok: true,
    data: new Blob([
      "image",
    ]),
  });
  let index = 0;
  mocks.create.mockImplementation(() =>
    Promise.resolve(`blob:preview-${index++}`),
  );
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});

afterEach(() => {
  usePreviewsStore().reset();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("preview scheduling", () => {
  it("deduplicates visible requests and reuses the completed object URL", async () => {
    const store = usePreviewsStore();
    const file = createBaseData();
    const first = store.get(file, "image", () => true);
    const second = store.get(file, "image", () => true);
    expect(await first).toBe("blob:preview-0");
    expect(await second).toBe("blob:preview-0");
    expect(await store.get(file, "image", () => true)).toBe("blob:preview-0");
    expect(mocks.request).toHaveBeenCalledOnce();
    expect(mocks.create).toHaveBeenCalledOnce();
  });

  it("releases one consumer immediately without aborting another consumer", async () => {
    let release: ((value: string) => void) | undefined;
    mocks.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const store = usePreviewsStore();
    const file = createBaseData();
    const controller = new AbortController();
    const first = store.get(file, "image", () => true, controller.signal);
    const second = store.get(file, "image", () => true);
    await vi.waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    controller.abort();
    await expect(first).resolves.toBeNull();
    expect(mocks.request.mock.calls[0]?.[1].signal.aborted).toBe(false);
    release?.("blob:shared");
    await expect(second).resolves.toBe("blob:shared");
    expect(mocks.request).toHaveBeenCalledOnce();
  });

  it("abandons the last consumer and revokes late results before retrying the same file", async () => {
    let release: ((value: string) => void) | undefined;
    mocks.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const store = usePreviewsStore();
    const file = createBaseData();
    const controller = new AbortController();
    const first = store.get(file, "image", () => true, controller.signal);
    await vi.waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    controller.abort();
    await expect(first).resolves.toBeNull();
    expect(mocks.request.mock.calls[0]?.[1].signal.aborted).toBe(true);
    const retry = store.get(file, "image", () => true);
    release?.("blob:abandoned");
    await expect(retry).resolves.toBe("blob:preview-0");
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:abandoned");
    expect(await store.get(file, "image", () => true)).toBe("blob:preview-0");
    expect(mocks.request).toHaveBeenCalledTimes(2);
  });

  it("removes cancelled queued consumers and ignores already aborted callers", async () => {
    let release: ((value: string) => void) | undefined;
    mocks.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const store = usePreviewsStore();
    const running = store.get(createBaseData(), "image", () => true);
    const file = createBaseData();
    const controller = new AbortController();
    const waiting = store.get(file, "image", () => true, controller.signal);
    controller.abort();
    await expect(waiting).resolves.toBeNull();
    await expect(
      store.get(file, "image", () => true, controller.signal),
    ).resolves.toBeNull();
    await vi.waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    release?.("blob:running");
    await running;
    expect(await store.get(file, "image", () => true)).toBe("blob:preview-0");
    expect(mocks.request).toHaveBeenCalledTimes(2);
  });

  it.each([
    "image",
    "video",
  ] as const)("bounds the %s network wait", async (type) => {
    vi.useFakeTimers();
    mocks.request.mockImplementationOnce(
      (_url, options) =>
        new Promise((resolve) => {
          options.signal.addEventListener(
            "abort",
            () =>
              resolve({
                ok: false,
                error: {
                  code: 0,
                  message: null,
                },
              }),
            {
              once: true,
            },
          );
        }),
    );
    const result = usePreviewsStore().get(createBaseData(), type, () => true);
    const signal = mocks.request.mock.calls[0]?.[1].signal as AbortSignal;
    await vi.advanceTimersByTimeAsync(9999);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    await expect(result).resolves.toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears its network timer before decoding and removes completed abort listeners", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, "removeEventListener");
    expect(
      await usePreviewsStore().get(
        createBaseData(),
        "image",
        () => true,
        controller.signal,
      ),
    ).toBe("blob:preview-0");
    expect(vi.getTimerCount()).toBe(0);
    expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
  });

  it("runs one decoder at a time and skips queued consumers that became invisible", async () => {
    let release: ((value: string) => void) | undefined;
    mocks.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const store = usePreviewsStore();
    const first = store.get(createBaseData(), "image", () => true);
    let visible = true;
    const hidden = store.get(createBaseData(), "image", () => visible);
    const third = store.get(createBaseData(), "video", () => true);
    await vi.waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    visible = false;
    release?.("blob:first");
    expect(await first).toBe("blob:first");
    expect(await hidden).toBeNull();
    expect(await third).toBe("blob:preview-0");
    expect(mocks.create).toHaveBeenCalledTimes(2);
    expect(mocks.request.mock.calls[1]?.[1]).toMatchObject({
      method: "HEAD",
    });
  });

  it.each([
    [
      "image",
      20_000_001,
    ],
    [
      "video",
      100_000_001,
    ],
    [
      "image",
      0,
    ],
  ] as const)(
    "skips %s sources of %i bytes before requesting",
    async (type, size) => {
      expect(
        await usePreviewsStore().get(
          createBaseData({
            size,
          }),
          type,
          () => true,
        ),
      ).toBeNull();
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );

  it.each([
    [
      "image",
      20_000_000,
    ],
    [
      "video",
      100_000_000,
    ],
  ] as const)("includes the %s byte-budget boundary", async (type, size) => {
    expect(
      await usePreviewsStore().get(
        createBaseData({
          size,
        }),
        type,
        () => true,
      ),
    ).toBe("blob:preview-0");
  });

  it("retains a failed fallback without repeatedly decoding unsupported media", async () => {
    mocks.create.mockRejectedValue(new Error("decode failed"));
    const store = usePreviewsStore();
    const file = createBaseData();
    expect(await store.get(file, "image", () => true)).toBeNull();
    expect(await store.get(file, "image", () => true)).toBeNull();
    expect(mocks.create).toHaveBeenCalledOnce();
  });

  it("settles queued jobs, aborts active requests and rejects stale results on reset", async () => {
    let release: ((value: string) => void) | undefined;
    mocks.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const store = usePreviewsStore();
    const running = store.get(createBaseData(), "image", () => true);
    const waiting = store.get(createBaseData(), "image", () => true);
    await vi.waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    const signal = mocks.request.mock.calls[0]?.[1].signal;
    store.reset();
    expect(signal.aborted).toBe(true);
    expect(await waiting).toBeNull();
    expect(await running).toBeNull();
    release?.("blob:obsolete");
    await vi.waitFor(() =>
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:obsolete"),
    );
    expect(await store.get(createBaseData(), "image", () => true)).toBe(
      "blob:preview-0",
    );
  });

  it("evicts and revokes the oldest object URL after 64 previews", async () => {
    const store = usePreviewsStore();
    const files = Array.from(
      {
        length: 65,
      },
      () => createBaseData(),
    );
    await Promise.all(
      files.map((file) => store.get(file, "image", () => true)),
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-0");
    store.reset();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(65);
  });
  it("settles all preview leases immediately when logout begins and blocks new work", {
    tags: [
      "auth",
    ],
  }, async () => {
    mocks.request.mockReturnValueOnce(new Promise(() => undefined));
    const store = usePreviewsStore();
    const requests = useRequestsStore();
    const file = createBaseData();
    const pending = store.get(file, "image", () => true);
    requests.stop();
    await expect(pending).resolves.toBeNull();
    expect(mocks.request.mock.calls[0]?.[1].signal.aborted).toBe(true);
    await expect(store.get(file, "image", () => true)).resolves.toBeNull();
    expect(mocks.request).toHaveBeenCalledOnce();
  });
});
