/**
 * Tests for files.
 *
 * @module-tag files
 */
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import usePreviewsStore from "~~/app/stores/previews/index.js";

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
    release?.("blob:obsolete");
    expect(await running).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:obsolete");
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
});
