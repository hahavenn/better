import abortable from "~/utils/fetch/abortable.js";

/**
 * Decode an image and release temporary pixel buffers after PNG encoding.
 *
 * @param image - Borrowed original or lazy loader started after support checks.
 * @param signal - Cancellation boundary for the current clipboard action.
 * @return PNG representation accepted by browser image clipboard APIs.
 */
async function __toPng(
  image: Blob | ((signal: AbortSignal) => Promise<Blob>),
  signal: AbortSignal,
): Promise<Blob> {
  signal.throwIfAborted();
  const source = typeof image === "function" ? await image(signal) : image;
  signal.throwIfAborted();
  const bitmap = await createImageBitmap(source);
  let canvas: HTMLCanvasElement | null = null;
  try {
    // Decoding itself cannot be aborted; a late bitmap still needs closing.
    signal.throwIfAborted();
    canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Image canvas unavailable");
    }
    context.drawImage(bitmap, 0, 0);
    const png = await new Promise<Blob>((resolve, reject) => {
      canvas?.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Image encoding failed"));
        }
      }, "image/png");
    });
    signal.throwIfAborted();
    return png;
  } finally {
    bitmap.close();
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

/**
 * Copy image bytes through a PNG clipboard representation.
 *
 * @description
 * Call directly from the click handler. Passing a pending PNG promise to
 * ClipboardItem preserves user activation while decoding/encoding finishes.
 * No source file, preview URL or capture state is changed.
 *
 * @param image - Image or lazy original loader receiving the operation signal.
 * @param signal - Aborted when the source, session or owning UI is discarded.
 * @return Completion of the browser clipboard write.
 */
export default async function (
  image: Blob | ((signal: AbortSignal) => Promise<Blob>),
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  if (
    !globalThis.navigator?.clipboard?.write ||
    typeof ClipboardItem === "undefined" ||
    (typeof ClipboardItem.supports === "function" &&
      !ClipboardItem.supports("image/png"))
  ) {
    throw new DOMException("Image clipboard unavailable", "NotSupportedError");
  }
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener("abort", cancel, {
    once: true,
  });
  const png = __toPng(image, controller.signal);
  // A rejected write may never consume its data promise; observe both lifetimes.
  png.catch(() => undefined);
  try {
    await abortable(
      () =>
        navigator.clipboard.write([
          new ClipboardItem({
            "image/png": png,
          }),
        ]),
      signal,
    );
    signal.throwIfAborted();
  } finally {
    controller.abort();
    signal.removeEventListener("abort", cancel);
  }
}
