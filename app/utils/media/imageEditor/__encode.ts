/**
 * Encode an owned output canvas while keeping cancellation promptly observable.
 *
 * @description
 * Browser encoding itself cannot be stopped. Aborting settles the consumer
 * immediately so it can release its canvas; a late callback cannot publish a
 * file or retain the editor through a pending await.
 *
 * @param canvas - Borrowed output canvas; its caller releases it in finally.
 * @param signal - Editor lifetime boundary.
 * @return Lossless PNG bytes, or rejection on failure/cancellation.
 */
export default function (
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<Blob> {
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
      canvas.toBlob((blob) => {
        release();
        if (signal.aborted) {
          reject(signal.reason);
        } else if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Image encoding failed"));
        }
      }, "image/png");
    } catch (error) {
      release();
      reject(error);
    }
  });
}
