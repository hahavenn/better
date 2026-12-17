import { Buffer } from "node:buffer";
import { crc32, inflateSync } from "node:zlib";

const CHUNK_TYPE_PATTERN = /^[A-Za-z]{4}$/;

/**
 * Inspect a bounded static PNG without allocating an unbounded decoded image.
 *
 * @param bytes - Complete encoded PNG, already bounded by the request reader.
 * @param maxSide - Maximum permitted width and height.
 * @return Dimensions after chunk, checksum and scanline validation, or null.
 */
export default function (bytes: Buffer, maxSide: number) {
  if (
    !bytes.subarray(0, 8).equals(
      Buffer.from([
        137,
        80,
        78,
        71,
        13,
        10,
        26,
        10,
      ]),
    )
  ) {
    return null;
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let stride = 0;
  let color = 0;
  let palette = false;
  let dataEnded = false;
  const data: Buffer[] = [];
  try {
    while (offset + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(offset);
      const end = offset + 12 + length;
      if (end > bytes.length) {
        return null;
      }
      const type = bytes.toString("ascii", offset + 4, offset + 8);
      if (!CHUNK_TYPE_PATTERN.test(type)) {
        return null;
      }
      const chunk = bytes.subarray(offset + 8, end - 4);
      if (
        crc32(bytes.subarray(offset + 4, end - 4)) !==
        bytes.readUInt32BE(end - 4)
      ) {
        return null;
      }
      if (offset === 8 && type !== "IHDR") {
        return null;
      }
      if (type === "IHDR") {
        if (offset !== 8 || length !== 13) {
          return null;
        }
        width = chunk.readUInt32BE(0);
        height = chunk.readUInt32BE(4);
        const depth = chunk[8] ?? 0;
        color = chunk[9] ?? -1;
        const channels =
          color === 0 || color === 3
            ? 1
            : color === 2
              ? 3
              : color === 4
                ? 2
                : color === 6
                  ? 4
                  : 0;
        const validDepth =
          color === 3
            ? [
                1,
                2,
                4,
                8,
              ].includes(depth)
            : color === 0
              ? [
                  1,
                  2,
                  4,
                  8,
                  16,
                ].includes(depth)
              : [
                  8,
                  16,
                ].includes(depth);
        if (
          !(width && height) ||
          width > maxSide ||
          height > maxSide ||
          !channels ||
          !validDepth ||
          chunk[10] !== 0 ||
          chunk[11] !== 0 ||
          chunk[12] !== 0
        ) {
          return null;
        }
        stride = Math.ceil((width * channels * depth) / 8);
      } else if (type === "PLTE") {
        if (
          palette ||
          data.length > 0 ||
          !length ||
          length > 768 ||
          length % 3 !== 0 ||
          color === 0 ||
          color === 4
        ) {
          return null;
        }
        palette = true;
      } else if (type === "IDAT") {
        if (dataEnded || (color === 3 && !palette)) {
          return null;
        }
        data.push(chunk);
      } else if (type === "IEND") {
        if (length || data.length === 0 || end !== bytes.length) {
          return null;
        }
        const expected = height * (stride + 1);
        const decoded = inflateSync(Buffer.concat(data), {
          maxOutputLength: expected,
        });
        if (decoded.length !== expected) {
          return null;
        }
        for (let row = 0; row < height; row++) {
          if ((decoded[row * (stride + 1)] ?? 255) > 4) {
            return null;
          }
        }
        return {
          width,
          height,
        };
      } else {
        if (
          [
            "acTL",
            "fcTL",
            "fdAT",
          ].includes(type) ||
          type.charAt(0) === type.charAt(0).toUpperCase()
        ) {
          return null;
        }
        if (data.length > 0) {
          dataEnded = true;
        }
      }
      offset = end;
    }
  } catch {
    return null;
  }
  return null;
}
