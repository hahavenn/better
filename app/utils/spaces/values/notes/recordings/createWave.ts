/**
 * Wrap committed mono PCM blocks in a playable WAVE file.
 *
 * @description
 * Blocks remain backed by browser files rather than a joined RAM buffer.
 * RF64 carries 64-bit sizes when a recording outgrows a RIFF size field.
 *
 * @param parts - Little-endian signed 16-bit PCM blocks
 * @param sampleRate - Shared sample rate of every recording segment
 * @param name - Download name
 * @return A complete audio file, including after an interrupted session
 */
export default function (
  parts: Blob[],
  sampleRate: number,
  name: string,
): File {
  const bytes = parts.reduce((total, part) => total + part.size, 0);
  // RIFF has a 32-bit size field; RF64 adds a ds64 chunk with 64-bit sizes.
  const extended = bytes + 36 > 0xff_ff_ff_ff;
  const header = new ArrayBuffer(extended ? 80 : 44);
  const view = new DataView(header);
  const text = (position: number, value: string) => {
    for (let index = 0; index < value.length; index++) {
      view.setUint8(position + index, value.charCodeAt(index));
    }
  };
  text(0, extended ? "RF64" : "RIFF");
  view.setUint32(4, extended ? 0xff_ff_ff_ff : bytes + 36, true);
  text(8, "WAVE");
  if (extended) {
    text(12, "ds64");
    view.setUint32(16, 28, true);
    // Container length excludes its first eight bytes; mono PCM16 uses two per sample.
    view.setBigUint64(20, BigInt(bytes + 72), true);
    view.setBigUint64(28, BigInt(bytes), true);
    view.setBigUint64(36, BigInt(bytes / 2), true);
    view.setUint32(44, 0, true);
  }
  // The optional ds64 chunk moves fmt/data while preserving the same PCM layout.
  const offset = extended ? 48 : 12;
  text(offset, "fmt ");
  view.setUint32(offset + 4, 16, true);
  view.setUint16(offset + 8, 1, true);
  view.setUint16(offset + 10, 1, true);
  view.setUint32(offset + 12, sampleRate, true);
  view.setUint32(offset + 16, sampleRate * 2, true);
  view.setUint16(offset + 20, 2, true);
  view.setUint16(offset + 22, 16, true);
  text(offset + 24, "data");
  view.setUint32(offset + 28, extended ? 0xff_ff_ff_ff : bytes, true);
  // Keep original file-backed parts instead of allocating one recording-sized buffer.
  return new File(
    [
      header,
      ...parts,
    ],
    name,
    {
      type: "audio/wav",
    },
  );
}
