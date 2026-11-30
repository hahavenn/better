/**
 * Recording container contracts.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import createWave from "~~/app/utils/spaces/values/notes/recordings/createWave.js";

afterEach(() => vi.unstubAllGlobals());

describe("recoverable PCM containers", () => {
  it("keeps segment order and writes a playable mono PCM16 RIFF header", async () => {
    const samples = new Int16Array([
      -32_768,
      -10,
      0,
      10,
      32_767,
    ]);
    const file = createWave(
      [
        new Blob([
          samples.buffer.slice(0, 4),
        ]),
        new Blob([
          samples.buffer.slice(4),
        ]),
      ],
      48_000,
      "continued.wav",
    );
    const bytes = await file.arrayBuffer();
    const header = new DataView(bytes);
    const text = new TextDecoder().decode(bytes.slice(0, 44));
    expect(text.slice(0, 4)).toBe("RIFF");
    expect(text.slice(8, 12)).toBe("WAVE");
    expect(header.getUint32(4, true)).toBe(46);
    expect(header.getUint16(20, true)).toBe(1);
    expect(header.getUint16(22, true)).toBe(1);
    expect(header.getUint32(24, true)).toBe(48_000);
    expect(header.getUint32(28, true)).toBe(96_000);
    expect(header.getUint16(32, true)).toBe(2);
    expect(header.getUint16(34, true)).toBe(16);
    expect(header.getUint32(40, true)).toBe(10);
    expect(new Int16Array(bytes.slice(44))).toEqual(samples);
    expect(file.name).toBe("continued.wav");
    expect(file.type).toBe("audio/wav");
  });

  it("uses RF64 lengths without allocating or reading a multi-gigabyte source", () => {
    const bytes = 0x1_00_00_00_00;
    const source = {
      size: bytes,
    } as Blob;
    const captured: BlobPart[][] = [];
    class Container {
      constructor(sourceParts: BlobPart[]) {
        captured.push(sourceParts);
      }
    }
    vi.stubGlobal("File", Container);
    createWave(
      [
        source,
      ],
      48_000,
      "long.wav",
    );
    const parts = captured[0];
    const buffer = parts?.[0] as ArrayBuffer;
    const view = new DataView(buffer);
    expect(buffer.byteLength).toBe(80);
    expect(new TextDecoder().decode(buffer.slice(0, 4))).toBe("RF64");
    expect(view.getBigUint64(20, true)).toBe(BigInt(bytes + 72));
    expect(view.getBigUint64(28, true)).toBe(BigInt(bytes));
    expect(view.getBigUint64(36, true)).toBe(BigInt(bytes / 2));
    expect(view.getUint32(76, true)).toBe(0xff_ff_ff_ff);
    expect(parts?.[1]).toBe(source);
  });
});
