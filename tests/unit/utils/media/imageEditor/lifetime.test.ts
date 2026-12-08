/**
 * Native decoder and encoder ownership.
 *
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import editor from "~~/app/utils/media/imageEditor/index.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe("image decode", () => {
  it("returns a borrowed bitmap and removes its abort listener", async () => {
    const bitmap = {
      close: vi.fn(),
    };
    const controller = new AbortController();
    const removed = vi.spyOn(controller.signal, "removeEventListener");
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    expect(await editor.decode(new Blob(), controller.signal)).toBe(bitmap);
    controller.abort();
    expect(bitmap.close).not.toHaveBeenCalled();
    expect(removed).toHaveBeenCalledWith("abort", expect.any(Function));
  });
  it("rejects cancellation promptly and closes a bitmap arriving later", async () => {
    let resolve: ((bitmap: ImageBitmap) => void) | undefined;
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(
        () =>
          new Promise<ImageBitmap>((done) => {
            resolve = done;
          }),
      ),
    );
    const controller = new AbortController();
    const close = vi.fn();
    const result = editor.decode(new Blob(), controller.signal);
    const rejected = expect(result).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    await rejected;
    resolve?.({
      close,
    } as unknown as ImageBitmap);
    await Promise.resolve();
    expect(close).toHaveBeenCalledOnce();
  });
  it("does not decode an already cancelled source", () => {
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);
    const controller = new AbortController();
    controller.abort();
    expect(() => editor.decode(new Blob(), controller.signal)).toThrow();
    expect(decode).not.toHaveBeenCalled();
  });
  it.each([
    true,
    false,
  ])(
    "releases listeners after decoder failure (synchronous=%s)",
    async (synchronous) => {
      const error = new Error("damaged");
      const controller = new AbortController();
      const removed = vi.spyOn(controller.signal, "removeEventListener");
      vi.stubGlobal(
        "createImageBitmap",
        vi.fn(() => {
          if (synchronous) {
            throw error;
          }
          return Promise.reject(error);
        }),
      );
      await expect(editor.decode(new Blob(), controller.signal)).rejects.toBe(
        error,
      );
      expect(removed).toHaveBeenCalledWith("abort", expect.any(Function));
    },
  );
});
describe("PNG encoding", () => {
  it("requests lossless PNG and returns its bytes", async () => {
    const blob = new Blob(
      [
        "png",
      ],
      {
        type: "image/png",
      },
    );
    const toBlob = vi.fn((done: BlobCallback) => done(blob));
    expect(
      await editor.encode(
        {
          toBlob,
        } as unknown as HTMLCanvasElement,
        new AbortController().signal,
      ),
    ).toBe(blob);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), "image/png");
  });
  it("rejects a null result without hiding the failure", async () => {
    await expect(
      editor.encode(
        {
          toBlob: (done: BlobCallback) => done(null),
        } as HTMLCanvasElement,
        new AbortController().signal,
      ),
    ).rejects.toThrow("Image encoding failed");
  });
  it("settles cancellation before a late encoding callback", async () => {
    let finish: BlobCallback | undefined;
    const controller = new AbortController();
    const result = editor.encode(
      {
        toBlob: (done: BlobCallback) => {
          finish = done;
        },
      } as HTMLCanvasElement,
      controller.signal,
    );
    const rejected = expect(result).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    await rejected;
    finish?.(
      new Blob([
        "late",
      ]),
    );
    await expect(result).rejects.toMatchObject({
      name: "AbortError",
    });
  });
  it("releases listeners if native encoding throws", async () => {
    const controller = new AbortController();
    const removed = vi.spyOn(controller.signal, "removeEventListener");
    await expect(
      editor.encode(
        {
          toBlob: () => {
            throw new Error("canvas");
          },
        } as unknown as HTMLCanvasElement,
        controller.signal,
      ),
    ).rejects.toThrow("canvas");
    expect(removed).toHaveBeenCalledWith("abort", expect.any(Function));
  });
});
