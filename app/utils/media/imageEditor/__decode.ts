/**
 * Decode an image with prompt owner cancellation and late bitmap release.
 *
 * @param source - Original encoded image bytes.
 * @param signal - Preview lifetime boundary.
 * @return Decoded bitmap; its caller must close it.
 */
export default function (
  source: Blob,
  signal: AbortSignal,
): Promise<ImageBitmap> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const release = () => signal.removeEventListener("abort", cancel);
    const cancel = () => {
      release();
      reject(signal.reason);
    };
    signal.addEventListener("abort", cancel, {
      once: true,
    });
    try {
      createImageBitmap(source).then(
        (bitmap) => {
          release();
          if (signal.aborted) {
            bitmap.close();
            reject(signal.reason);
          } else {
            resolve(bitmap);
          }
        },
        (error: unknown) => {
          release();
          reject(error);
        },
      );
    } catch (error) {
      release();
      reject(error);
    }
  });
}
