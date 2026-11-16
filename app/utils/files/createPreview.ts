import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Render a bounded image or video frame with browser-native media decoding.
 *
 * @param source - Local image blob or protected video URL
 * @param type - Media type
 * @param signal - Cancellation signal
 *
 * @return Temporary preview object URL
 */
export default async function (
  source: Blob | string,
  type: "image" | "video",
  signal: AbortSignal,
): Promise<string> {
  const local = typeof source !== "string";
  const url = local ? URL.createObjectURL(source) : source;
  const media =
    type === "image" ? new Image() : document.createElement("video");
  const canvas = document.createElement("canvas");
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      cancel = () =>
        reject(new DOMException("Preview cancelled", "AbortError"));
      signal.addEventListener("abort", cancel, {
        once: true,
      });
      timeout = setTimeout(
        () =>
          reject(
            CustomError.create({
              code: CustomError.codes.RETRY,
              message: "Preview timeout",
            }),
          ),
        10_000,
      );
      media.onerror = () =>
        reject(
          CustomError.create({
            code: CustomError.codes.INVALID,
            message: "Unsupported media",
          }),
        );
      if (media instanceof HTMLImageElement) {
        media.onload = () => resolve();
      } else {
        media.muted = true;
        media.preload = "auto";
        media.playsInline = true;
        media.onloadedmetadata = () => {
          media.currentTime = Number.isFinite(media.duration)
            ? Math.min(0.5, media.duration / 2)
            : 0;
        };
        media.onseeked = () => resolve();
        media.onloadeddata = () => {
          if (media.currentTime === 0) {
            resolve();
          }
        };
      }
      media.src = url;
      if (signal.aborted) {
        cancel();
      }
    });
    signal.throwIfAborted();
    const width =
      media instanceof HTMLImageElement ? media.naturalWidth : media.videoWidth;
    const height =
      media instanceof HTMLImageElement
        ? media.naturalHeight
        : media.videoHeight;
    if (width <= 0 || height <= 0 || width * height > 40_000_000) {
      throw CustomError.create({
        code: CustomError.codes.INVALID,
        message: "Media dimensions exceed preview budget",
      });
    }
    const scale = Math.min(1, 640 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      throw CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Canvas unavailable",
      });
    }
    context.drawImage(media, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(
                CustomError.create({
                  code: CustomError.codes.FATAL,
                  message: "Preview encoding failed",
                }),
              ),
        "image/webp",
        0.8,
      ),
    );
    signal.throwIfAborted();
    return URL.createObjectURL(blob);
  } finally {
    clearTimeout(timeout);
    if (cancel) {
      signal.removeEventListener("abort", cancel);
    }
    media.onload = null;
    media.onerror = null;
    if (media instanceof HTMLVideoElement) {
      media.pause();
      media.onseeked = null;
      media.onloadeddata = null;
      media.onloadedmetadata = null;
      media.removeAttribute("src");
      media.load();
    } else {
      media.src = "";
    }
    if (local) {
      URL.revokeObjectURL(url);
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}
