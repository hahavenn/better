/**
 * Tests for files.
 *
 * @module-tag files
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createPreview from "~~/app/utils/files/createPreview.js";
import CustomError from "~~/shared/helpers/error/customError.js";

const media: {
  image: TestImage | null;
  video: TestVideo | null;
  auto: boolean;
} = {
  image: null,
  video: null,
  auto: true,
};
const draw = vi.fn();
const clearVideo = vi.fn();
const pause = vi.fn();
let canvas: {
  width: number;
  height: number;
  getContext: () => unknown;
  toBlob: (callback: (blob: Blob | null) => void) => void;
};

class TestImage {
  naturalWidth = 1280;
  naturalHeight = 720;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(value: string) {
    if (value && media.auto) {
      queueMicrotask(() => this.onload?.());
    }
  }
}

class TestVideo {
  videoWidth = 1920;
  videoHeight = 1080;
  duration = 2;
  currentTime = 0;
  onseeked: (() => void) | null = null;
  onloadedmetadata: (() => void) | null = null;
  onloadeddata: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = pause;
  load = clearVideo;
  removeAttribute = clearVideo;
  set src(value: string) {
    if (value && media.auto) {
      queueMicrotask(() => {
        this.onloadedmetadata?.();
        this.onseeked?.();
      });
    }
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  media.auto = true;
  media.image = null;
  media.video = null;
  canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      drawImage: draw,
    }),
    toBlob: (callback) =>
      callback(
        new Blob(
          [
            "preview",
          ],
          {
            type: "image/webp",
          },
        ),
      ),
  };
  vi.stubGlobal("HTMLImageElement", TestImage);
  vi.stubGlobal("HTMLVideoElement", TestVideo);
  vi.stubGlobal(
    "Image",
    class extends TestImage {
      constructor() {
        super();
        media.image = this;
      }
    },
  );
  vi.stubGlobal("document", {
    createElement: (tag: string) => {
      if (tag === "canvas") {
        return canvas;
      }
      media.video = new TestVideo();
      return media.video;
    },
  });
  let id = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(
    () => `blob:preview-${id++}`,
  );
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("createPreview", () => {
  it("scales image decoding to a 640px edge and releases its original URL and canvas", async () => {
    const result = await createPreview(
      new Blob([
        "source",
      ]),
      "image",
      new AbortController().signal,
    );
    expect(result).toBe("blob:preview-1");
    expect(draw).toHaveBeenCalledWith(media.image, 0, 0, 640, 360);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-0");
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    expect(media.image?.onload).toBeNull();
  });

  it("captures a video frame from the protected URL and stops decoding afterward", async () => {
    expect(
      await createPreview(
        "/protected/video",
        "video",
        new AbortController().signal,
      ),
    ).toBe("blob:preview-0");
    expect(draw).toHaveBeenCalledWith(media.video, 0, 0, 640, 360);
    expect(pause).toHaveBeenCalledOnce();
    expect(clearVideo).toHaveBeenCalled();
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith("/protected/video");
  });

  it("rejects decoded images above the pixel budget before drawing", async () => {
    media.auto = false;
    const pending = createPreview(
      new Blob([
        "source",
      ]),
      "image",
      new AbortController().signal,
    );
    if (!media.image) {
      throw new Error("Missing media");
    }
    media.image.naturalWidth = 10_000;
    media.image.naturalHeight = 10_000;
    media.image.onload?.();
    await expect(pending).rejects.toEqual({
      code: CustomError.codes.INVALID,
      message: "Media dimensions exceed preview budget",
    });
    expect(draw).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-0");
  });

  it("times out stalled decoding and clears callbacks", async () => {
    vi.useFakeTimers();
    media.auto = false;
    const pending = createPreview(
      new Blob([
        "source",
      ]),
      "image",
      new AbortController().signal,
    );
    const rejected = expect(pending).rejects.toEqual({
      code: CustomError.codes.RETRY,
      message: "Preview timeout",
    });
    await vi.advanceTimersByTimeAsync(10_000);
    await rejected;
    expect(media.image?.onload).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it("handles cancellation, unsupported media and failed canvas encoding", async () => {
    media.auto = false;
    const controller = new AbortController();
    const cancelled = createPreview(
      new Blob([
        "source",
      ]),
      "image",
      controller.signal,
    );
    controller.abort();
    await expect(cancelled).rejects.toMatchObject({
      name: "AbortError",
    });
    const unsupported = createPreview(
      new Blob([
        "source",
      ]),
      "image",
      new AbortController().signal,
    );
    media.image?.onerror?.();
    await expect(unsupported).rejects.toEqual({
      code: CustomError.codes.INVALID,
      message: "Unsupported media",
    });
    media.auto = true;
    canvas.toBlob = (callback) => callback(null);
    await expect(
      createPreview(
        new Blob([
          "source",
        ]),
        "image",
        new AbortController().signal,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.FATAL,
      message: "Preview encoding failed",
    });
  });
  it("reports an unavailable canvas and releases the original URL", async () => {
    canvas.getContext = () => null;
    await expect(
      createPreview(
        new Blob([
          "source",
        ]),
        "image",
        new AbortController().signal,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.FATAL,
      message: "Canvas unavailable",
    });
    expect(draw).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-0");
    expect(media.image?.onload).toBeNull();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });
});
