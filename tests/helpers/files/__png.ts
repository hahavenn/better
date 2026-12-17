import { Buffer } from "node:buffer";
import { crc32, deflateSync } from "node:zlib";

/**
 * Build a deterministic RGBA PNG without filesystem or browser dependencies.
 *
 * @param width - Pixel width.
 * @param height - Pixel height; defaults to width.
 * @param filter - Scanline filter byte, including invalid values for negatives.
 * @return Complete encoded static PNG.
 */
export default function (
  width = 8,
  height = width,
  filter = 0,
): Buffer<ArrayBuffer> {
  const chunk = (type: string, data: Buffer) => {
    const encoded = Buffer.alloc(data.length + 12);
    encoded.writeUInt32BE(data.length);
    encoded.write(type, 4, "ascii");
    data.copy(encoded, 8);
    encoded.writeUInt32BE(crc32(encoded.subarray(4, -4)), encoded.length - 4);
    return encoded;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const rows = Buffer.alloc(height * (width * 4 + 1), 128);
  for (let row = 0; row < height; row++) {
    rows[row * (width * 4 + 1)] = filter;
  }
  return Buffer.concat([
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
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
