/**
 * Read UTF-8 CSV in chunks with a parser worker owned by this pass.
 *
 * @param file - Local CSV file
 * @param signal - Cancellation signal for the current pass
 * @param visit - Receives the cells and one-based record number including the
 *   header. Return false to stop after the current record.
 */
export default async function (
  file: File,
  signal: AbortSignal,
  visit: (row: string[], line: number) => boolean | Promise<boolean>,
) {
  signal.throwIfAborted();

  const worker = new Worker(
    new URL(
      "../../../../workers/spaces/passwords/transfer.worker.ts",
      import.meta.url,
    ),
    {
      type: "module",
    },
  );

  /**
   * Read one chunk at a time and signal end of input with a null message.
   *
   * @yields The next slice of the file or the final flush signal
   */
  function* chunks() {
    const size = 32_768;

    for (let start = 0; start < file.size; start += size) {
      signal.throwIfAborted();
      yield file.slice(start, start + size).arrayBuffer();
    }

    yield null;
  }

  /**
   * Wait for the worker to parse this chunk before reading more input.
   *
   * @param bytes - Input chunk or null to finish the stream
   * @return Rows completed by this chunk
   */
  function parse(bytes: ArrayBuffer | null) {
    signal.throwIfAborted();

    return new Promise<string[][]>((resolve, reject) => {
      const cancel = () => reject(signal.reason);

      const fail = () => {
        signal.removeEventListener("abort", cancel);
        reject(new Error("invalid"));
      };

      worker.onerror = fail;
      worker.onmessage = ({ data }: MessageEvent<string[][] | null>) => {
        signal.removeEventListener("abort", cancel);

        if (data) {
          resolve(data);
        } else {
          fail();
        }
      };

      signal.addEventListener("abort", cancel, {
        once: true,
      });
      worker.postMessage(
        bytes,
        bytes
          ? [
              bytes,
            ]
          : [],
      );
    });
  }

  const position = {
    line: 0,
  };

  try {
    for await (const bytes of chunks()) {
      const rows = await parse(bytes);

      for await (const row of rows) {
        signal.throwIfAborted();
        position.line += 1;

        if (!(await visit(row, position.line))) {
          return;
        }
      }
    }

    if (position.line === 0) {
      throw new Error("invalid");
    }
  } finally {
    worker.terminate();
  }
}
