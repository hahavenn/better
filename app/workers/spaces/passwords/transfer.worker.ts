/**
 * Parse password imports without blocking the UI or loading the whole CSV.
 *
 * @description
 * Keep the UTF-8 decoder and CSV parser alive across chunks so characters
 * and quoted fields can span chunk boundaries. The caller processes each
 * batch before sending more bytes and terminates the worker after each pass.
 */

import { parse } from "csv-parse/browser/esm";

const parser = parse({
  bom: true,
  cast: false,
  trim: false,
  relax_column_count: true,
  skip_empty_lines: true,
});

const decoder = new TextDecoder("utf-8", {
  fatal: true,
});

const pending: string[][] = [];

function fail() {
  globalThis.postMessage(null);
}

function flush(error?: unknown) {
  if (error) {
    fail();
    return;
  }
  globalThis.postMessage(pending);
  pending.length = 0;
}

parser.on("data", (row: string[]) => pending.push(row));
parser.on("error", fail);
parser.once("end", () => flush());

/**
 * Accept the next CSV chunk or flush the decoder on a null message.
 *
 * @description
 * Each reply contains the records completed in this chunk. A null reply
 * indicates a decoding or parsing failure.
 */
globalThis.onmessage = ({ data }: MessageEvent<ArrayBuffer | null>) => {
  try {
    if (data === null) {
      parser.end(decoder.decode());
    } else {
      parser.write(
        decoder.decode(data, {
          stream: true,
        }),
        flush,
      );
    }
  } catch {
    fail();
  }
};
