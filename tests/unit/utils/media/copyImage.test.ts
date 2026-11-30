/**
 * Image clipboard source and release contracts.
 *
 * @module-tag files
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import copyImage from "~~/app/utils/media/copyImage.js";

const png = new Blob(
  [
    "png",
  ],
  {
    type: "image/png",
  },
);
const close = vi.fn();
const canvas = {
  width: 0,
  height: 0,
  getContext: vi.fn(() => ({
    drawImage: vi.fn(),
  })),
  toBlob: vi.fn((callback: BlobCallback) => callback(png)),
};
let representations: Record<string, Promise<Blob>>;
const write = vi.fn(async () => {
  await representations["image/png"];
});
class Item {
  static supports = vi.fn(() => true);
  constructor(data: Record<string, Promise<Blob>>) {
    representations = data;
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("navigator", {
    clipboard: {
      write,
    },
  });
  vi.stubGlobal("ClipboardItem", Item);
  vi.stubGlobal("document", {
    createElement: () => canvas,
  });
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(() =>
      Promise.resolve({
        width: 640,
        height: 480,
        close,
      }),
    ),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("image clipboard", () => {
  it("submits clipboard writing in the click stack before loading finishes", async () => {
    let finish: ((value: Blob) => void) | undefined;
    const source = vi.fn(
      () =>
        new Promise<Blob>((resolve) => {
          finish = resolve;
        }),
    );
    const result = copyImage(source, new AbortController().signal);
    expect(source).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledOnce();
    expect(createImageBitmap).not.toHaveBeenCalled();
    finish?.(
      new Blob([
        "original",
      ]),
    );
    await result;
    expect(await representations["image/png"]).toBe(png);
    expect(close).toHaveBeenCalledOnce();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });

  it("keeps the borrowed blob unchanged and releases the decoder", async () => {
    const source = new Blob(
      [
        "photo",
      ],
      {
        type: "image/jpeg",
      },
    );
    await copyImage(source, new AbortController().signal);
    expect(createImageBitmap).toHaveBeenCalledWith(source);
    expect(await source.text()).toBe("photo");
    expect(close).toHaveBeenCalledOnce();
  });

  it("does not start loading when image clipboard support is missing", async () => {
    vi.stubGlobal("ClipboardItem", undefined);
    const source = vi.fn();
    await expect(
      copyImage(source, new AbortController().signal),
    ).rejects.toMatchObject({
      name: "NotSupportedError",
    });
    expect(source).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it("settles cancellation before a late native write or decode and closes late bitmaps", async () => {
    let decode:
      | ((value: { width: number; height: number; close: () => void }) => void)
      | undefined;
    vi.mocked(createImageBitmap).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          decode = resolve;
        }) as Promise<ImageBitmap>,
    );
    write.mockImplementationOnce(() => new Promise(() => undefined));
    const controller = new AbortController();
    const result = copyImage(
      new Blob([
        "photo",
      ]),
      controller.signal,
    );
    const rejected = expect(result).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    await rejected;
    decode?.({
      width: 1,
      height: 1,
      close,
    });
    await expect(representations["image/png"]).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(close).toHaveBeenCalledOnce();
  });

  it("propagates encoding failure and releases its buffers", async () => {
    canvas.toBlob.mockImplementationOnce((callback) => callback(null));
    await expect(
      copyImage(
        new Blob([
          "photo",
        ]),
        new AbortController().signal,
      ),
    ).rejects.toThrow("Image encoding failed");
    expect(close).toHaveBeenCalledOnce();
    expect(canvas.width).toBe(0);
  });
});
