/**
 * Bounded static PNG inspection.
 *
 * @module-tag files
 */
import { crc32 } from "node:zlib";
import { describe, expect, it } from "vitest";

import FilesUtils from "~~/server/utils/files/index.js";
import png from "~~/tests/helpers/files/__png.js";

describe("PNG inspection", () => {
  it("accepts transparent RGBA images at the maximum dimensions", () => {
    expect(FilesUtils.pngMetadata(png(1024), 1024)).toEqual({
      width: 1024,
      height: 1024,
    });
    expect(FilesUtils.pngMetadata(png(1, 2), 1024)).toEqual({
      width: 1,
      height: 2,
    });
  });
  it("rejects dimensions over the output bound before inflation", () => {
    expect(FilesUtils.pngMetadata(png(1025, 1), 1024)).toBeNull();
    expect(FilesUtils.pngMetadata(png(1, 1025), 1024)).toBeNull();
  });
  it.each([
    0,
    1,
    7,
    8,
    15,
    32,
    45,
  ])("rejects truncated images at byte %s", (end) => {
    expect(FilesUtils.pngMetadata(png().subarray(0, end), 1024)).toBeNull();
  });
  it("rejects corrupt checksums, trailing bytes and invalid scanline filters", () => {
    const broken = png();
    broken[20] = 255 - (broken[20] ?? 0);
    expect(FilesUtils.pngMetadata(broken, 1024)).toBeNull();
    expect(
      FilesUtils.pngMetadata(
        Buffer.concat([
          png(),
          Buffer.from("extra"),
        ]),
        1024,
      ),
    ).toBeNull();
    expect(FilesUtils.pngMetadata(png(8, 8, 5), 1024)).toBeNull();
    expect(FilesUtils.pngMetadata(Buffer.from("not png"), 1024)).toBeNull();
  });
  it.each([
    "acTL",
    "fcTL",
    "fdAT",
  ])("rejects the animation chunk %s even with a valid checksum", (type) => {
    const image = png();
    const animation = Buffer.alloc(20);
    animation.writeUInt32BE(8);
    animation.write(type, 4, "ascii");
    animation.writeUInt32BE(crc32(animation.subarray(4, -4)), 16);
    expect(
      FilesUtils.pngMetadata(
        Buffer.concat([
          image.subarray(0, 33),
          animation,
          image.subarray(33),
        ]),
        1024,
      ),
    ).toBeNull();
  });
});
